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
  const db = firebase.database();
  const auth = firebase.auth();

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
  let historyTimer = null;

  // Disable UI until auth completes
  setUIEnabled(false);

  // Anonymous auth
  auth.signInAnonymously().catch(err => console.error("Anonymous sign-in failed:", err));

  // Enable buttons only after auth
  auth.onAuthStateChanged(user => {
    if (user) {
      console.log("Signed in anonymously as", user.uid);
      if (initialized) setUIEnabled(true);
    }
  });

  function setUIEnabled(enabled) {
    [addButton, resetButton, playerInput].forEach(el => el.disabled = !enabled);
  }

  // History toggle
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
      explicitReset = true;
      currentLadder = [];
      updateLadder();
      explicitReset = false;
    }
  }

  function updateLadder() {
    if (!auth.currentUser) {
      console.warn("Cannot write ladder yet, not signed in");
      return;
    }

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

  ladderRef.on("value", snapshot => {
    const ladderData = snapshot.val();
    if (Array.isArray(ladderData)) currentLadder = ladderData;
    else currentLadder = [];
    renderLadder(currentLadder);

    if (!initialized) {
      initialized = true;
      if (auth.currentUser) setUIEnabled(true);
    }
  });

  addButton.addEventListener("click", addPlayer);
  resetButton.addEventListener("click", resetLadder);

  // Expose for inline onclick
  window.moveUp = moveUp;
  window.moveDown = moveDown;
  window.removePlayer = removePlayer;
</script>
