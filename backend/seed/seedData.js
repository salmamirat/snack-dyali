const bcrypt = require("bcryptjs");
const { Plat, User } = require("../models");

// Same 12 plats as the mobile offline seed, so online and offline
// show the same menu on first run.
const SEED_PLATS = [
  { nom: "Tacos Poulet", prix: 35, categorie: "Tacos", disponible: true },
  { nom: "Tacos Viande Hachée", prix: 40, categorie: "Tacos", disponible: true },
  { nom: "Tacos Mixte", prix: 45, categorie: "Tacos", disponible: true },
  { nom: "Sandwich Poulet", prix: 25, categorie: "Sandwichs", disponible: true },
  { nom: "Sandwich Thon", prix: 20, categorie: "Sandwichs", disponible: true },
  { nom: "Sandwich Viande", prix: 28, categorie: "Sandwichs", disponible: true },
  { nom: "Burger Bœuf", prix: 32, categorie: "Burgers", disponible: true },
  { nom: "Pizza Margherita", prix: 45, categorie: "Pizzas", disponible: true },
  { nom: "Panini 3 Fromages", prix: 28, categorie: "Paninis", disponible: true },
  { nom: "Jus d'Orange", prix: 15, categorie: "Boissons", disponible: true },
  { nom: "Soda 33cl", prix: 8, categorie: "Boissons", disponible: true },
  { nom: "Eau Minérale 50cl", prix: 5, categorie: "Boissons", disponible: true },
];

// Runs once on an empty database; never overwrites existing data.
async function seedData() {
  if ((await Plat.count()) === 0) {
    await Plat.bulkCreate(SEED_PLATS);
    console.log("Seed: 12 plats inserted");
  }

  const demoEmail = "demo@snackdyali.local";
  if (!(await User.findOne({ where: { email: demoEmail } }))) {
    await User.create({
      name: "Demo",
      email: demoEmail,
      password: await bcrypt.hash("demo1234", 10),
    });
    console.log("Seed: demo user created");
  }
}

module.exports = { seedData, SEED_PLATS };
