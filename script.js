// --- Firebase configuration ---
// API key is injected at deploy time via firebase-config.js; all other
// values are public project identifiers and safe to commit.
if (!window.__FIREBASE_API_KEY__) {
  throw new Error(
    "Missing Firebase API key. Ensure firebase-config.js is loaded before script.js."
  );
}

const firebaseConfig = {
  apiKey: window.__FIREBASE_API_KEY__,
  authDomain: "spm-ladder.firebaseapp.com",
  databaseURL: "https://spm-ladder-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "spm-ladder",
  storageBucket: "spm-ladder.firebasestorage.app",
  messagingSenderId: "164520026060",
  appId: "1:164520026060:web:dea9bea89096a302b38769"
};

// --- initialize firebase app and sign in anonymously ---
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
firebase.auth().signInAnonymously();

const ladderRef = db.ref("ladder");
const listEl = document.getElementById("ladderList");

// --- Add player ---
document.getElementById("addBtn").onclick = async () => {
  const name = document.getElementById("playerName").value.trim();
  if (!name) return;

  const snapshot = await ladderRef.get();
  let ladder = snapshot.val() || [];
  if (!Array.isArray(ladder)) ladder = Object.values(ladder);

  ladder.push(name);
  await ladderRef.set(ladder);

  document.getElementById("playerName").value = "";
};

// // --- Move player up/down ---
// async function movePlayer(index, direction, ladder) {
//   const newIndex = index + direction;
//   if (newIndex < 0 || newIndex >= ladder.length) return;

//   [ladder[index], ladder[newIndex]] = [ladder[newIndex], ladder[index]];
//   await ladderRef.set(ladder);
// }

function movePlayer(index, direction, currentLadder) {
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= currentLadder.length) return;

  // Make a copy and swap positions
  const updated = [...currentLadder];
  [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];

  // Write back the clean array
  ladderRef.set(updated).catch(err => console.error("Reorder error:", err));
}


// // --- Listen for ladder changes ---
// ladderRef.on("value", snap => {
//   const ladder = snap.val() || [];
//   if (!Array.isArray(ladder)) return; // skip if data corrupted

//   listEl.innerHTML = "";

//   ladder.forEach((name, i) => {
//     const li = document.createElement("li");
//     li.textContent = name;

//     const btns = document.createElement("div");
//     btns.classList.add("player-buttons");

//     const upBtn = document.createElement("button");
//     upBtn.textContent = "↑";
//     upBtn.onclick = () => movePlayer(i, -1, ladder);

//     const downBtn = document.createElement("button");
//     downBtn.textContent = "↓";
//     downBtn.onclick = () => movePlayer(i, 1, ladder);

//     btns.appendChild(upBtn);
//     btns.appendChild(downBtn);
//     li.appendChild(btns);
//     listEl.appendChild(li);
//   });
// });

firebase.auth().onAuthStateChanged(user => {
  if (user) {
    console.log("✅ Signed in anonymously:", user.uid);
    attachLadderListener();
  } else {
    console.warn("⚠️ Signed out, retrying anonymous sign-in...");
    firebase.auth().signInAnonymously();
  }
});

// function attachLadderListener() {
//   ladderRef.on("value", snap => {
//     const data = snap.val() || {};
//     let ladder = [];
//     let keyList = [];

//     if (Array.isArray(data)) {
//       ladder = data;
//       keyList = ladder.map((_, i) => i);
//     } else {
//       keyList = Object.keys(data);
//       ladder = Object.values(data);
//     }

//     listEl.innerHTML = "";
//     ladder.forEach((name, i) => {
//       const li = document.createElement("li");
//       li.textContent = name;

//       const btns = document.createElement("div");
//       btns.classList.add("player-buttons");

//       const upBtn = document.createElement("button");
//       upBtn.textContent = "↑";
//       upBtn.onclick = () => movePlayer(keyList, i, -1, data);

//       const downBtn = document.createElement("button");
//       downBtn.textContent = "↓";
//       downBtn.onclick = () => movePlayer(keyList, i, 1, data);

//       btns.appendChild(upBtn);
//       btns.appendChild(downBtn);
//       li.appendChild(btns);
//       listEl.appendChild(li);
//     });
//   });
// }
function attachLadderListener() {
  ladderRef.on("value", snap => {
    const data = snap.val() || [];
    if (!Array.isArray(data)) return;

    listEl.innerHTML = "";
    data.forEach((name, i) => {
      const li = document.createElement("li");
      li.textContent = name;

      const btns = document.createElement("div");
      btns.classList.add("player-buttons");

      const upBtn = document.createElement("button");
      upBtn.textContent = "↑";
      upBtn.onclick = () => movePlayer(i, -1, data);

      const downBtn = document.createElement("button");
      downBtn.textContent = "↓";
      downBtn.onclick = () => movePlayer(i, 1, data);

      btns.appendChild(upBtn);
      btns.appendChild(downBtn);
      li.appendChild(btns);
      listEl.appendChild(li);
    });
  });
}



// --- Listen for game played updates
document.getElementById("updateMatchBtn").onclick = () => {
  const winner = document.getElementById("winnerName").value.trim();
  const loser = document.getElementById("loserName").value.trim();
  if (!winner || !loser) return;

  ladderRef.once("value").then(snap => {
    const data = snap.val() || {};
    const keys = Object.keys(data);
    const names = Object.values(data);

    const winnerIndex = names.indexOf(winner);
    const loserIndex = names.indexOf(loser);

    if (winnerIndex === -1 || loserIndex === -1) {
      console.warn("⚠️ One or both players not found in ladder");
      return;
    }

    // If winner is already above loser, nothing to do
    if (winnerIndex < loserIndex) return;

    // Swap winner and loser positions
    [names[winnerIndex], names[loserIndex]] = [names[loserIndex], names[winnerIndex]];

    // Rebuild object with same keys
    const newData = {};
    keys.forEach((k, i) => newData[k] = names[i]);
    ladderRef.set(newData);

    // Clear inputs
    document.getElementById("winnerName").value = "";
    document.getElementById("loserName").value = "";
  });
};
