const userSchema = require('../models/userSchema');
const {validationResult} = require('express-validator');
const {sendVerificationEmail, sendPasswordResetEmail} = require('../utils/emailService');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

// Stores a new token and returns the access token as a cookie
const sendTokenResponse = async(user, statusCode, res)=>{
    const accessToken = jwt.sign(
        { id: user._id, role: user.role},
        process.env.JWT_SECRET,
        {expiresIn: process.env.JWT_EXPIRE},
    );

    const refreshToken = jwt.sign(
        { id: user._id, },
        process.env.JWT_REFRESH_TOKEN,
        {expiresIn: process.env.JWT_REFRESH_EXPIRE},
    );

    user.refreshToken = refreshToken;
    await user.save({validateBeforeSave: false});

    const cookieOptions = {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    };

    
    res
    .status(statusCode)
    .cookie("token", accessToken, cookieOptions)
    .json({
        success: true, 
        accessToken,
        refreshToken, 
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isEmailVerified: user.isEmailVerified,
        },
    });
};

// Registers user as well as sends a verification email
exports.register = async(req, res, next) => {

    const errors = validationResult(req);
    if(!errors.isEmpty()) 
        return res.status(400).json({success: false, errors: errors.array()});

    try{

        const{name, email, password} = req.body;

        const userExists = await userSchema.findOne({email});
        if(userExists) 
            return res.status(400).json({success: false, message: 
            "User already exists"})

            const user = await userSchema.create({name, email, password});
            const verificationToken = user.getEmailVerificationToken();

            await user.save();

            const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
            
            try{
                await sendVerificationEmail(user, verificationUrl);
                res.status(201).json({success: true, message: "Check your email"})
            }catch(error){
                user.emailVerificationToken=undefined;
                user.emailVerificationExpire=undefined;
                await user.save({validateBeforeSave: false})
                return res.status(500).json({success: false, message: "email could not be sent" });
            }  
    } catch(error) {
        console.error("Something went wrong");
        next(error)
    }
};

// Uses a token sent to the user's email to verify their account
exports.verifyEmail = async (req, res, next)=>{
   try{
     const {token} = req.params;

    //hash the token from the url
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");;
    

    // search using hashed version of token
    const user = await userSchema.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpire: { $gt: Date.now() },
    });

    if(!user) return res.status(400).json({
        success: false,
        message: "invalid Link: Token expired or already used",
    })

    // clear token and verify user
    user.isEmailVerified= true;
    user.emailVerificationToken=undefined;
    user.emailVerificationExpire=undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        success: true,
        message: "Email verified successfully"
    });
   }catch(error){
        next(error);
   }
};

// Upon request, a new verification token will be sent to the user's email
exports.resendVerification = async(req, res, next)=>{
    try{
        const user = await userSchema.findOne({email: req.body.email});

        if(!user) return res.status(404).json({success: false, message:
            "User not found"});

    const verificationToken = user.getEmailVerificationToken();
    await user.save({validateBeforeSave: false});

    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

    await sendVerificationEmail(user, verificationUrl);
    res.status(200).json({success: true, message: "Email resent"});

    }catch(error){
        next(error)
    }
};

// Checks if the user's email and password match, and then gives them a login token
exports.login = async (req, res, next) => {
    try{
        const {email, password} = req.body;
    const user = await userSchema.findOne({email}).select("+password");

    if(!user || !(await user.matchPassword(password))){
        return res
        .status(401)
        .json({success: false, message: "Invalid credentials"});
    }

    sendTokenResponse(user, 200, res);
    } catch(error){
        next(error);
    }
};

exports.logout = async (req, res)=>{
    res.cookie("token", "none", {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
    });
    res.status(200).json({success: true, message: "logged out"});
};

// refresh token
exports.refreshToken = async (req, res, next) => { 
    const { refreshToken } = req.body;

    if (!refreshToken) 
        return res.status(401).json({
        success: false, 
        message: "No token",
    });

    try {

        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_TOKEN);
        const user = await userSchema.findById(decoded.id);

        if (!user || user.refreshToken !== refreshToken) {
            return res.status(401).json({
            success: false, 
            message: "Invalid refresh   token"
            });
        }
        
        const accessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE },
        );

        res.json({ success: true, accessToken });

    } catch(error) {

        res.status(401).json({
            success: false, 
            message: "Invalid refresh token"});
    }
};

// forgot password
exports.forgotPassword = async (req, res, next) => {
    try{
        const user = await userSchema.findOne({email: req.body.email});

        if(!user) return res.status(404).json({success: false, 
            message: "User not found"});

            const resetToken = user.getResetPasswordToken();
            await user.save({validateBeforeSave: false});

            const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

            await  sendPasswordResetEmail(user, resetUrl);

            res.status(200).json({success: true, message: "reset email sent"});

    }catch(error){
        next(error)
    }
};

// reset password
exports.resetPassword = async(req, res, next) =>{
    try{
        const hashedToken = crypto.createHash("sha256").update(req.params.token).
        digest("hex");

        const user = await userSchema.findOne({
            resetPasswordToken: hashedToken, 
            resetPasswordExpire: { $gt: Date.now()},
        });

        if (!user) 
            return res.status(400).json({success:false, 
            message: "invalid token"})

            user.password = req.body.password;
            user.resetPasswordToken = undefined,
            user.resetPasswordExpire = undefined,
            await user.save();

            res.status(200).json({
                success:true,
                message: "password updated",
            });
    }catch(error){
        next(error)
    }
};

exports.getMe = async (req, res) => {
    res.json({success: true, user: req.user})
};

exports.userDashboard = async (req, res) => {
    res.json({success: true, message: "User Dashboard"})
};

exports.adminDashboard = async (req, res) => {
    res.json({success: true, message: "Admin Dashboard"})
};
