require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require("firebase-admin");
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());



const serviceAccount = require("./firebase-admin-key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
// MongoDB Connection URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.aekf2wv.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {

  try {
    // await client.connect();


    // custom middleware
    const verifyToken = async (req, res, next)=>{
      const authHeader =req.headers.authorization;
      if(!authHeader){
        return res.status(401).send({message: 'unauthrized access'})
      }
      token = authHeader.split(' ')[1];
      if(!token){
        return res.status(401).send({message: 'unauthorized access'})
      }
      
      try{
        const decoded = await admin.auth().verifyIdToken(token);
        req.decoded = decoded;
        next();
      }catch(err){
        // return res.status(403).send({message: 'forbidden access'})
      }
    }




    const foodCollection = client.db('foodDB').collection('foods');
    const requestCollection = client.db('foodDB').collection('requests');
    

    // 🔸 Get all available foods
    app.get('/foods', async (req, res) => {
      const result = await foodCollection.find({ status: 'available' }).toArray();
      res.send(result);
    });

    // 🔸 Get single food details (with ObjectId validation)


    // 🔸 Get only logged-in user's foods
    app.get('/myFoods',verifyToken, async (req, res) => {
      const userEmail = req.query.email;
      const result = await foodCollection.find({ donorEmail: userEmail }).toArray();
      res.send(result);
    });

    // 🔸 Featured foods (sorted by quantity)
    app.get('/foods/featured', async (req, res) => {
      try {
        const featuredFoods = await foodCollection
          .find({ status: 'available' })
          .sort({ quantity: -1 })
          .limit(6)
          .toArray();

        res.send(featuredFoods);
      } catch (error) {
        console.error('Error fetching featured foods:', error);
        res.status(500).send({ error: 'Internal server error' });
      }
    });

    // 🔸 Get single food details (with ObjectId validation)
    app.get('/foods/:id', async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ error: 'Invalid food ID format' });
      }
      const food = await foodCollection.findOne({ _id: new ObjectId(id) });
      res.send(food);
    });
    
    app.post('/foods/myRequests', async(req, res)=>{
      const data = req.body;
      const query = {_id: new ObjectId(data._id)}
      foodCollection.updateOne(query, {$set:{
        status: "requested"
      }})
      const foods = await foodCollection.updateOne(query,{$set:{status: "requested"}})
      
      const result = await requestCollection.insertOne(data)
      console.log("foods",foods);
      res.send(result)
    })
    app.get('/foods/myRequests/:email',verifyToken, async (req, res) => {
      const email = req.params.email;
      
      const result = await requestCollection.find({requesterEmail: email}).toArray()
      console.log(email, result);
      res.send(result)
    });

    // 🔸 Add new food
    app.post('/foods', async (req, res) => {
      const newFood = req.body;
      const result = await foodCollection.insertOne(newFood);
      res.send(result);
    });

    // 🔸 Delete food (with ObjectId validation)
    app.delete('/foods/:id', async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ error: 'Invalid food ID format' });
      }
      const result = await foodCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // 🔸 Update full food info (with ObjectId validation)
    app.patch('/foods/update/:id', async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ error: 'Invalid food ID format' });
      }

      try {
        const updatedData = req.body;
        const result = await foodCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );

        if (result.modifiedCount > 0) {
          res.send({ message: 'Food updated successfully' });
        } else {
          res.status(404).send({ error: 'Food not updated or not found' });
        }
      } catch (error) {
        console.error('Error updating food:', error);
        res.status(500).send({ error: 'Server error' });
      }
    });

    // 🔸 Change status to "requested" (with ObjectId validation)
    app.patch('/foods/:id', async (req, res) => {
      const id = req.params.id;
      if (!ObjectId.isValid(id)) {
        return res.status(400).send({ error: 'Invalid food ID format' });
      }

      const updateDoc = { $set: { status: 'requested' } };
      const result = await foodCollection.updateOne(
        { _id: new ObjectId(id) },
        updateDoc
      );
      res.send(result);
    });

    // ✅ DB ping
    await client.db('admin').command({ ping: 1 });
    console.log('✅ Connected to MongoDB successfully');
  } finally {
    // Keep connection alive during development
    // await client.close();
  }
}
run().catch(console.dir);

// Root
app.get('/', (req, res) => {
  res.send('🚀 FoodyHub API is running...');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});