const User = require('../models/userSchema');


exports.getProfile = async(req, res,) => {
    try{
        const user = await User.findById(req.user.id)

        if(!user){
            return status(404).json({
                success: false, 
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true, 
            user: {
                id: user._id, 
                name: user.name,
                email: user.email,
                role: user.role, 
                isEmailVerified: user.isEmailVerified.valueOf,
                createdAt: user.createdAt
            },
        });
    } catch(error){
        console.error(error)
        res.status(500).json({
            success: false, 
            message: "Server Error"
        })
    };

}