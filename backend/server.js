const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const cors = require("cors");

const sequelize = require("./config/database");
const { seedData } = require("./seed/seedData");
const { apiReference } = require("@scalar/express-api-reference");
const openapi = require("./docs/openapi");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing: copy backend/.env.example to backend/.env");
  process.exit(1);
}

const app = express();

app.use(helmet());
app.use(morgan("dev"));
app.use(cors());
app.use(express.json());

app.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Server is running",
  });
});

app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/plats", require("./routes/plat.routes"));

app.use(
  "/docs",
  apiReference({
    spec: {
      content: openapi,
    },
  })
);

sequelize
  .authenticate()
  .then(() => {
    console.log("Database connected");
    return sequelize.sync();
  })
  .then(() => seedData())
  .then(() => {
    console.log("Tables synchronized");

    app.listen(process.env.PORT || 3000, () => {
      console.log(
        `Server running on http://localhost:${process.env.PORT || 3000}`
      );
    });
  })
  .catch((error) => {
    console.error(error);
  });