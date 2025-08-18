<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js"></script>
<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js"></script>
<script src="https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js"></script>

<script>
  // --- Firebase config ---
  const firebaseConfig = {
    apiKey: "AIzaSyCTfDaYZ5e7frfkVQpnJS460a5_xOI2cwA",
    authDomain: "spm-ladder.firebaseapp.com",
    databaseURL: "https://spm-ladder-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "spm-ladder",
    storageBucket: "spm-ladder.firebasestorage.app",
    messagingSenderId: "164520026060",
    appId: "1:164520026060:web:a68ce945f128bec4b38769"
  };

  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.database();

  // --- Refs (set after login) ---
  let ladderRef = null;
  let historyRef = null;

  // --- UI elements ---
  const ladderEl = document.getElementById("ladder");
  const playerInput = document.getElementById("playerInput");
  const addButton = document.getElementById("addButton");
  const resetButton = document.getElementById("resetButton");
  const viewHistoryBtn = document.getElementById("viewHistoryBtn");
  const historyContainer = document.getElementById("historyContainer");

  let currentLadder = [];
  let authReady = false;

  // --- Disable UI initially ---
  setUIEnabled(false);
  function setUIEnabled(enabled) {
    [addButton, resetButton, playerInput].forEach(el => el.disabled = !enabled);
  }

  // --- Auth flow ---
  function startAuth() {
    auth.signInAnonymously().catch(err => {
      console.error("❌ Anonymous sign-in failed:", err);
      setTimeout(startAuth, 2000);
    });
  }
  startAuth();

  auth.onAuthStateChanged(user => {
    if (user) {
      console.log("✅ Signed in anonymously:", user.uid);
      authReady = true;
      initDatabase();
      setUIEnabled(true);
    } else {
      console.warn("⚠️ Signed out");
      authReady = false;
      setUIEnabled(false);
    }
  });

  // --- Database listeners ---
  function initDatabase() {
    if (!authReady) return;

    ladderRef = db.ref("ladder");
    historyRef = db.ref("ladderHistory");

    ladderRef.on("value", snapshot => {
      const ladderData = snapshot.val();
      currentLadder = Array.isArray(ladderData) ? ladderData : [];
      renderLadder(currentLadder);
    });
  }

  // --- Rendering ---
  function renderLadder(players) {
    ladderEl.innerHTML = "";
    players.forEach((player, index) => {
      const li = document.createElement("li");
      li.className = "flex justify-between items-center bg-gray-100 px-4 py-2 rounded";
      li.innerHTML = `
        <span>${index + 1}. ${player}</span>
        <div class="space-x-2">
          ${index > 0 ? `<button onclick="moveUp(${index})">↑</button>` : ""}
          ${index < players.length - 1 ? `<button onclick="moveDown(${index})">↓</button>` : ""}
          <button onclick="removePlayer(${index})">✖</button>
        </div>
      `;
      ladderEl.appendChild(li);
    });
  }

  // --- Actions ---
  window.addPlayer = function() {
    const name = playerInput.value.trim();
    if (!name) return;
    currentLadder.push(name);
    saveLadder();
    playerInput.value = "";
  };

  window.removePlayer = function(index) {
    currentLadder.splice(index, 1);
    saveLadder();
  };

  window.moveUp = function(index) {
    [currentLadder[index - 1], currentLadder[index]] = [currentLadder[index], currentLadder[index - 1]];
    saveLadder();
  };

  window.moveDown = function(index) {
    [currentLadder[index + 1], currentLadder[index]] = [currentLadder[index], currentLadder[index + 1]];
    saveLadder();
  };

  window.resetLadder = function() {
    if (confirm("Reset ladder?")) {
      saveHistory();
      currentLadder = [];
      saveLadder();
    }
  };

  // --- DB save functions ---
  function saveLadder() {
    if (!authReady) return;
    ladderRef.set(currentLadder).catch(err => {
      console.error("❌ Save ladder failed:", err);
    });
  }

  function saveHistory() {
    if (!authReady) return;
    const entry = {
      timestamp: new Date().toISOString(),
      ladder: currentLadder
    };
    historyRef.push(entry).catch(err => {
      console.error("❌ Save history failed:", err);
    });
  }

  window.viewHistory = function() {
    if (!authReady) return;
    historyRef.once("value").then(snapshot => {
      const history = snapshot.val() || {};
      historyContainer.innerHTML = Object.values(history).map(h =>
        `<div class="mb-2 p-2 border rounded">
          <strong>${h.timestamp}</strong><br>
          ${h.ladder.join(", ")}
        </div>`
      ).join("");
    });
  };
</script>
