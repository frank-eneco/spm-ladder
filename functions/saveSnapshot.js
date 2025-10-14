const admin = require("firebase-admin");

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: "https://spm-ladder-default-rtdb.europe-west1.firebasedatabase.app/"
});

async function saveSnapshot() {
    try {
        const snapshot = await admin.database().ref("ladder").once("value");
        const data = snapshot.val();

        if (!data) {
            console.log("No ladder data to save today.");
            return;
        }

        const today = new Date().toISOString().split("T")[0];
        await admin.database().ref("snapshots/" + today).set(data);
        console.log(`Saved ladder snapshot for ${today}`);

        process.exit(0); // exit cleanly
    } catch (err) { // catch any errors
        console.error("Error saving snapshot:", err);
        process.exit(1);
    }
}

saveSnapshot();
