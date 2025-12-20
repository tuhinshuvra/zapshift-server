const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const dotenv = require("dotenv");

require("dotenv").config();

const PORT = process.env.PORT || 5000;

const app = express();

// middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.bbxcwfm.mongodb.net/zapshiftDB?retryWrites=true&w=majority`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

app.get("/", (req, res) => {
    res.send("ZapShift Server Running 🚚");
});

async function run() {
    try {
        await client.connect();

        const db = client.db('zapshiftdb');
        const serviceCenterCollection = db.collection('serviceCenters');
        const parcelCollection = db.collection('parcels');

        app.get("/centers", async (req, res) => {
            const centers = await serviceCenterCollection.find().toArray();
            res.send(centers);
        })

        app.get("/parcels", async (req, res) => {
            try {
                const userEmail = req.query.email;
                const query = userEmail ? { sender: userEmail } : {};
                const options = {
                    sort: { creation_date: -1 }
                }
                const parcels = parcelCollection.find(query, options);
                const result = await parcels.toArray();
                res.send(result);
            }
            catch (error) {
                console.log("Error fetching parcels", error);
                res.status(500).send({ message: "Failed to get parcels" });
            }
        })

        app.post("/parcels", async (req, res) => {
            try {
                const newParcel = req.body;
                const result = await parcelCollection.insertOne(newParcel);
                res.send(result);
            } catch (error) {
                console.error("Error Inserting Parcel : ", error);
                res.status(500).send({ message: 'Failed to create parcel' });
            }
        });

        app.delete("/parcels/:id", async (req, res) => {
            try {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) };
                const result = await parcelCollection.deleteOne(query);
                res.send(result)
            } catch (error) {
                console.error("Error deleting parcel:", error);
                res.status(500).send({ message: "Failed to delete parcel" });
            }
        });




        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});