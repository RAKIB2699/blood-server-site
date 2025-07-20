require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion } = require('mongodb');


const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());




const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.aekf2wv.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;


const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {

    await client.connect();

    const foodCollection = client.db('foodDB').collection('foods')

    app.get('/foods', async (req, res) => {
      const result = await foodCollection.find().toArray();
      res.send(result)
    })

    app.get('/foods', async (req, res) => {
      const result = await foodCollection
        .find({ status: "available" })
        .sort({ expireDate: 1 }) // Sort by expiration date (earliest first)
        .toArray();
      res.send(result);
    });


    app.post('/foods', async (req, res) => {
      const newUser = req.body;
      const result = await foodCollection.insertOne(newUser);
      res.send(result)
    })

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

    // await client.close();
  }
}
run().catch(console.dir);




app.get('/', (req, res) => {
  res.send('FoodyHub API is running...');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
