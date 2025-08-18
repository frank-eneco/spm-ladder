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

  // --- References (will be used after login) ---
  let ladderRef = null;
  let historyRef = null;

  const ladderEl = document.getElementById("ladder");
  const playerInput = document.getElementById("playerInput");
  const addButton = document.getElementById("addButton");
  const resetButton = document.getElementById("resetButton");
  const viewHistoryBtn = document.getElementById("viewHistoryBtn");
  const historyContainer = document.getElementById("historyContainer");

  let currentLadder = [];
  let initialized = false;
  let explicitReset = false;
  let authReady = false;
  let historyTimer = null;

  // --- Disable UI initially ---
  setUIEnabled(false);

  function setUIEnabled(enabled) {
    [addButton, resetButton, playerInput].forEach(el => el.disabled = !enabled);
  }

  // --- Auth flow ---
  function startAuth() {
    auth.signInAnonymously().catch(err => {
      console.error("Anonymous sign-in failed:", err);
      // retry after short delay
      setTimeout(startAuth, 2000);
    });
  }
  startAuth();

  auth.onAuthStateChanged(user => {
    if (user) {
      console.log("✅ Signed in anonymously:", user.uid);
      authReady = true;
      initDatabase();
    } else {
      console.warn("⚠️ Signed out");
      authReady = false;
      setUIEnabled(false);
    }
  });

  // --- Initialize database listeners after auth ---
  function initDatabase() {
    if (!authReady) return;

    ladderRef = db.ref("ladder");
    historyRef = db.ref("ladderHistory");

    ladderRef.on("value", snapshot => {
      const ladderData = snapshot.val();
      currentLadder = Array.isArray(ladderData) ? ladderData : [];
      renderLadder(currentLadder);

      if (!initialized) {
        initialized = true;
        if (authReady) setUIEnabled(true);
      }
    });
  }

  // --- Ladder rendering ---
  function renderLadder(players) {
    ladderEl.innerHTML = "";
    players.forEach((player, index) => {
      const li = document.createElement("li");
      li.className = "flex justify-between items-center bg-gray-100 px-4 py-2 rounded";
      li.innerHTML = `
        <span>${index + 1}. ${player}</span>
        <div class="space-x-2">
          ${index > 0 ? `<button class="text-blue-600" onclick="moveUp(${index})">↑</button>` : ""}
          ${index < players.length - 1 ? `<button class="text-blue-600" onclick="moveDown(${index})">↓</button>` : ""}
          <button class="text-red-600" onclick="removePlayer(${index})">✖</button>
        </div>
      `;
      ladderEl.appendChild(li);
    });
  }

  // --- Player actions ---
  function addPlayer() {
    const name = playerInput.value.t
