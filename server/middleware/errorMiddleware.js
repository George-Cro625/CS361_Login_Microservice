class ErrorResponse extends Error{
    constructor(message, statusCode){
        super(message);
        this.statusCode = statusCode

        Error.captureStackTrace(this, this.constructor);
    }
}

const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    
    error.message = err.message;

    if(process.env.NODE_ENV === "development"){
        console.log("Error", err);
    }

    if(err.name === "CastError"){
        const message = "Resource not found";
        error = new ErrorResponse(message, 404);
    }

    // mongoose duplicate key errors
    if(err.name === 11000){
        const filed = Object.keys(err.keyValue)[0];
        const message = `${filed.charAt(0).toUpperCase()+ filed.slice(1)}
        Already exists`;

        err = new ErrorResponse(message, 400);
    }

    // mongoose validation error
    if(err.name === "ValidationError"){
        const message = Object.values(err.errors).map((val)=> val.message).join(", ");

        err = new ErrorResponse(message, 400);

    }

    // JWT validation error
    if(err.name === "JsonWebTokenError"){
        const message = "Invalid Token";

        err = new ErrorResponse(message, 401);

    }

    if(err.name === "TokenExpiredError"){
        const message = "Token Expired";

        err = new ErrorResponse(message, 401);

    }

    res.status(err.statusCode || 500).json({
        success: false,
        message: error.message || "Server Error",
        ...(process.env.NODE_ENV === "development" && {stack: error.stack}),
    });
};

const notFound = (req, res, next) => {
    const error = new ErrorResponse(`Route not found - ${req.originalRUl}`, 404);
    next(error);
};


module.exports = {
    ErrorResponse, 
    errorHandler, 
    notFound,
};