const jwt = require("jsonwebtoken");
const User = require("../models/userSchema");


const protect = async (req, res, next) => {
    let token;

    if(req.cookies && req.cookies.token){
        token = req.cookies.token;
    } else if(req.headers.authorization && req.headers.authorization.startsWith("Bearer")
    ){
        token = req.headers.authorization.split(" ")[1];
    }

    if(!token){
        return res.status(401).json({
            success: false,
            message: "Access denied, please log in to continue",
        })
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = await User.findById(decoded.id).select("-password");

        if (!req.user){
            return res.status(401).json({
                success: false, 
                message: "The user belinging to this token no longer exists"
            })
        }
        next();
        
    } catch(error) {
            console.error("Auth Middleware Error", error.message);

            if(error.name === "TokenExpiredError"){
                return res.status(401).json({
                    success: false, 
                    message: "Your session has expired. please log in again",
                });
            }

            return res.status(401).json({
                success: false, 
                message: "Invalid token, Not authorized",
            });
        }
    };

    module.exports = {protect}