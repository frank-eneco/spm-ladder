  // --- Firebase config ---
// Your web app's Firebase configuration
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

  // --- References ---
  const ladderRef = db.ref("ladder");
  const historyRef = db.ref("ladderHistory");

  const ladderEl = document.getElementById("ladder");
  const playerInput = document.getElementById("playerInput");
  const addButton = document.getElementById("addButton");
  const resetButton = document.getElementById("resetButton");
  const viewHistoryBtn = document.getElementById('viewHistoryBtn');
  const historyContainer = document.getElementById('historyContainer');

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

  // --- Anonymous auth ---
  auth.signInAnonymously().catch(err => console.error("Anonymous sign-in failed:", err));

  auth.onAuthStateChanged(user => {
    if (user) {
      console.log("Signed in anonymously:", user.uid);
      authReady = true;
      if (initialized) setUIEnabled(true);
    } else {
      authReady = false;
      setUIEnabled(false);
    }
  });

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
    const name = playerInput.value.trim();
    if (!initialized || !authReady || !name) return;
    currentLadder.push(name);
    playerInput.value = "";
    updateLadder();
  }

  function removePlayer(index) {
    if (!initialized || !authReady) return;
    currentLadder.splice(index, 1);
    updateLadder();
  }

  function moveUp(index) {
    if (!initialized || !authReady || index <= 0) return;
    [currentLadder[index-1], currentLadder[index]] = [currentLadder[index], currentLadder[index-1]];
    updateLadder();
  }

  function moveDown(index) {
    if (!initialized || !authReady || index >= currentLadder.length-1) return;
    [currentLadder[index+1], currentLadder[index]] = [currentLadder[index], currentLadder[index+1]];
    updateLadder();
  }

  function resetLadder() {
    if (!initialized || !authReady) return;
    if (confirm("Are you sure you want to reset the ladder?")) {
      explicitReset = true;
      currentLadder = [];
      updateLadder();
      explicitReset = false;
    }
  }

  // --- Ladder updates ---
  function updateLadder() {
    if (!authReady) {
      console.warn("Cannot write: auth not ready");
      return;
    }

    // Prevent accidental empty writes
    if (currentLadder.length === 0 && !explicitReset) return;

    ladderRef.transaction(() => currentLadder, (error, committed) => {
      if (error) console.error("Ladder update failed:", error);
      else if (committed) {
        if (historyTimer) clearTimeout(historyTimer);
        historyTimer = setTimeout(() => {
          historyRef.push({
            timestamp: new Date().toISOString(),
            ladder: currentLadder
          });
        }, 400);
      }
    });
  }

  // --- Sync from Firebase ---
  ladderRef.on("value", snapshot => {
    const ladderData = snapshot.val();
    if (Array.isArray(ladderData)) currentLadder = ladderData;
    else currentLadder = [];
    renderLadder(currentLadder);

    if (!initialized) {
      initialized = true;
      if (authReady) setUIEnabled(true);
    }
  });

  // --- Button handlers ---
  addButton.addEventListener("click", addPlayer);
  resetButton.addEventListener("click", resetLadder);
  viewHistoryBtn.addEventListener('click', () => historyContainer.classList.toggle('hidden'));

  // --- Expose for inline HTML onclick ---
  window.moveUp = moveUp;
  window.moveDown = moveDown;
  window.removePlayer = removePlayer;

</script>
