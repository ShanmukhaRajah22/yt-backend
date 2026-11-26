import dotenv from 'dotenv'
import connectToDB from './db/dbConnect.js'
import app from './app.js'

dotenv.config()

connectToDB()
.then(() => {
    const PORT = process.env.PORT || 8000

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server is listening on: ${PORT}`)
    })
})
.catch((error) => console.log("MongoDB connection failed!!!: ", error))