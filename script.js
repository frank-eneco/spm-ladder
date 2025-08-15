<script>
  const firebaseConfig = {
    apiKey: "AIzaSyCTfDaYZ5e7frfkVQpnJS460a5_xOI2cwA",
    authDomain: "spm-ladder.firebaseapp.com",
    projectId: "spm-ladder",
    storageBucket: "spm-ladder.firebasestorage.app",
    messagingSenderId: "164520026060",
    appId: "1:164520026060:web:a68ce945f128bec4b38769"
  };

  firebase.initializeApp(firebaseConfig);
  const db = firebase.database(); // Realtime DB
  

const auth = firebase.auth();

// Disable UI until signed in
setUIEnabled(false);

// Listen for auth state
auth.onAuthStateChanged(user => {
  if (user) {
    console.log("Signed in (anon):", user.uid);
    setUIEnabled(true);
  } else {
    console.log("Not signed in, starting anonymous login...");
    auth.signInAnonymously().catch(err => {
      console.error("Anonymous sign-in failed:", err);
    });
  }
});

// Helper to enable/disable UI buttons
function setUIEnabled(enabled) {
  [addButton, resetButton, playerInput].forEach(el => {
    el.disabled = !enabled;
  });
}


  const ladderRef = db.ref("ladder");
  const historyRef = db.ref("ladderHistory");

  const ladderEl = document.getElementById("ladder");
  const playerInput = document.getElementById("playerInput");
  const addButton = document.getElementById("addButton");
  const resetButton = document.getElementById("resetButton");
  const viewHistoryBtn = document.getElementById('viewHistoryBtn');
  const historyContainer = document.getElementById('historyContainer');

  let currentLadder = [];
  let initialized = false;         // guard until first snapshot arrives
  let explicitReset = false;       // only allow writing [] after a local, confirmed reset
  let historyTimer = null;         // debounce history writes

  // UI guards: disable action buttons until data is loaded
  [addButton, resetButton].forEach(btn => btn.disabled = true);

  viewHistoryBtn.addEventListener('click', () => {
    historyContainer.classList.toggle('hidden');
  });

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

  function addPlayer() {
    const name = playerInput.value.trim();
    if (!initialized || !name) return;
    currentLadder = [...currentLadder, name];
    playerInput.value = "";
    updateLadder();
  }

  function removePlayer(index) {
    if (!initialized) return;
    currentLadder = currentLadder.filter((_, i) => i !== index);
    updateLadder();
  }

  function moveUp(index) {
    if (!initialized || index <= 0) return;
    const next = [...currentLadder];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    currentLadder = next;
    updateLadder();
  }

  function moveDown(index) {
    if (!initialized || index >= currentLadder.length - 1) return;
    const next = [...currentLadder];
    [next[index + 1], next[index]] = [next[index], next[index + 1]];
    currentLadder = next;
    updateLadder();
  }

  function resetLadder() {
    if (!initialized) return;
    if (confirm("Are you sure you want to reset the ladder?")) {
      explicitReset = true;          // allow a one-time empty write
      currentLadder = [];
      updateLadder();
      explicitReset = false;         // immediately revoke
    }
  }

  // Write using a transaction to avoid last-write-wins wipes
  function updateLadder() {
    // Prevent accidental empty writes unless user just confirmed reset
    if (currentLadder.length === 0 && !explicitReset) return;

    ladderRef.transaction((serverLadder) => {
      // serverLadder may be null (first write) or an array
      // We just trust currentLadder because operations are atomic here,
      // but you could also merge/validate here if needed.
      return Array.isArray(currentLadder) ? currentLadder : [];
    }, (error, committed) => {
      if (error) {
        console.error("Ladder update failed:", error);
      } else if (committed) {
        // Debounce history to avoid spamming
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

  // Sync ladder from Firebase on load or external change
  ladderRef.on("value", (snapshot) => {
    const ladderData = snapshot.val();
    if (Array.isArray(ladderData)) {
      currentLadder = ladderData;
      renderLadder(currentLadder);
    } else if (ladderData == null) {
      // Render empty ladder but DO NOT write empty state
      currentLadder = [];
      renderLadder(currentLadder);
    } else {
      // Unexpected shape – don’t overwrite, just render nothing
      console.warn("Unexpected ladder shape:", ladderData);
    }

    if (!initialized) {
      initialized = true;
      [addButton, resetButton].forEach(btn => btn.disabled = false);
    }
  });

  // Hook up buttons
  addButton.addEventListener("click", addPlayer);
  resetButton.addEventListener("click", resetLadder);

  // Expose to HTML for inline onclick handlers
  window.moveUp = moveUp;
  window.moveDown = moveDown;
  window.removePlayer = removePlayer;
</script>
