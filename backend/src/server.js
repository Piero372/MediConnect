
import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("       MEDICONNECT API");
    console.log("--------------------------------");
    console.log(`Servidor: http://localhost:${PORT}`);
    console.log(`Estado: Ejecutándose correctamente`);
});
