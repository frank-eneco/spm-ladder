const auth = firebase.auth();
const ladderRef = db.ref("ladder");
const historyRef = db.ref("ladderHistory");

const ladderEl = document.getElementById("ladder");
const playerInput = document.getElementById("playerInput");
const addButton = document.getElementById("addButton");
const resetButton = document.getElementById("resetButton");
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const historyContainer = document.getElementById('historyContainer');

// Disable buttons until auth succeeds
setUIEnabled(false);

// Sign in anonymously
auth.signInAnonymously().catch(err => console.error(err));

// Enable buttons only after auth
auth.onAuthStateChanged(user => {
  if (user) {
    console.log("Signed in as", user.uid);
    setUIEnabled(true);
  }
});

function setUIEnabled(enabled) {
  [addButton, resetButton, playerInput].forEach(el => el.disabled = !enabled);
}

// Example updateLadder() block
function updateLadder() {
  if (!auth.currentUser) {
    console.warn("Not signed in yet — cannot write ladder");
    return;
  }

  if (currentLadder.length === 0 && !explicitReset) return;

  ladderRef.transaction(serverLadder => currentLadder, (error, committed) => {
    if (error) console.error("Ladder update failed:", error);
  });
}
