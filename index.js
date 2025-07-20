require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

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
    await client.connect();

    const foodCollection = client.db('foodDB').collection('foods');

    // 🔸 Get all available foods
    app.get('/foods', async (req, res) => {
      const result = await foodCollection.find({ status: "available" }).toArray();
      res.send(result);
    });

    // 🔸 Get single food details
    app.get('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const food = await foodCollection.findOne({ _id: new ObjectId(id) });
      res.send(food);
    });

    // 🔸 Get only logged-in user's foods
    app.get('/myFoods', async (req, res) => {
      const userEmail = req.query.email;
      const result = await foodCollection.find({ donorEmail: userEmail }).toArray();
      res.send(result);
    });

    // 🔸 Add new food
    app.post('/foods', async (req, res) => {
      const newFood = req.body;
      const result = await foodCollection.insertOne(newFood);
      res.send(result);
    });

    // 🔸 Delete food
    app.delete('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const result = await foodCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // ✅ 🔸 Update full food information
    app.patch('/foods/update/:id', async (req, res) => {
      try {
        const id = req.params.id;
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

    // ✅ 🔸 Update only status to "requested"
    app.patch('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const updateDoc = {
        $set: { status: "requested" },
      };
      const result = await foodCollection.updateOne(
        { _id: new ObjectId(id) },
        updateDoc
      );
      res.send(result);
    });

    // Ping DB to verify connection
    await client.db("admin").command({ ping: 1 });
    console.log("✅ Connected to MongoDB successfully");
  } finally {
    // Keep the connection alive during development
    // await client.close();
  }
}
run().catch(console.dir);

// Root route
app.get('/', (req, res) => {
  res.send('🚀 FoodyHub API is running...');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
