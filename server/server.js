require('dotenv').config();
const app = require('./app');
const connnectDB = require(`./config/db`);

// Connect to database
connnectDB();

const PORT = process.env.PORT || 5001; 

const server = app.listen(PORT, ()=>{
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}
    `);
});

process.on("unhandledRejection", (err) => {
    console.log(`Error: ${err.message}`);
    server.close(() => process.exit(1));
})