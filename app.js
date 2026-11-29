// Utilizing your stored configuration for initialization
const bubble = document.getElementById('bubble');
const pitchVal = document.getElementById('pitch-val');
const rollVal = document.getElementById('roll-val');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const zeroBtn = document.getElementById('zero-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const audioToggle = document.getElementById('audio-toggle');
const percentToggle = document.getElementById('percent-toggle');



let pitchOffset = 0;
let rollOffset = 0;
let lastPitch = 0;
let lastRoll = 0;
let isMeasuring = false;
let hasReading = false;
let zeroOnStart = false;

let isLevel = false;
let audioContext;
let isAudioEnabled = false;
let currentUnit = 'degrees'; // Default unit

function playLevelSound() {
    if (!isAudioEnabled) return;

    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.error("Web Audio API is not supported in this browser");
            return;
        }
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = 'sine';
    oscillator.frequency.value = 880; // A5 note
    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.5, audioContext.currentTime + 0.01);
    gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function unitSymbol() {
    return currentUnit === 'degrees' ? '°' : '%';
}

// Degrees are shown as-is; percent is slope/grade, i.e. rise over run.
function formatAngle(angle) {
    const value = currentUnit === 'degrees'
        ? angle
        : Math.tan(angle * Math.PI / 180) * 100;
    return `${Math.round(value)}${unitSymbol()}`;
}

// Re-renders from the last known reading, so switching units updates
// immediately instead of waiting for the next orientation event.
function renderReadout() {
    if (!hasReading) {
        pitchVal.innerText = `-${unitSymbol()}`;
        rollVal.innerText = `-${unitSymbol()}`;
        return;
    }
    pitchVal.innerText = formatAngle(lastPitch - pitchOffset);
    rollVal.innerText = formatAngle(lastRoll - rollOffset);
}

function setUnit(unit) {
    currentUnit = unit;
    const isPercent = unit === 'percent';
    const span = percentToggle.querySelector('span');
    percentToggle.classList.toggle('bg-cyan-600', isPercent);
    span.classList.toggle('translate-x-6', isPercent);
    percentToggle.setAttribute('aria-checked', String(isPercent));
    try {
        localStorage.setItem('unit', unit);
    } catch (e) {
        // Storage unavailable (private mode) - the toggle still works for this session.
    }
    renderReadout();
}

function handleOrientation(event) {
    if (zeroOnStart) {
    pitchOffset = event.beta;
    rollOffset = event.gamma;
    zeroOnStart = false;
    }

    lastPitch = event.beta;
    lastRoll = event.gamma;
    
    // Beta: front-back tilt (-180 to 180)
    // Gamma: left-right tilt (-90 to 90)
    let x = lastPitch - pitchOffset; 
    let y = lastRoll - rollOffset;

    hasReading = true;

    // Constrain values for visual bubble
    const maxTilt = 20;
    const multiplier = 5; // Scale movement

    // Update UI
    renderReadout();

    // Move bubble (X and Y are swapped for intuitive flat surface mapping)
    const moveX = Math.max(Math.min(y * multiplier, 100), -100);
    const moveY = Math.max(Math.min(x * multiplier, 100), -100);
    
    bubble.style.transform = `translate(${moveX}px, ${moveY}px)`;
    
    // Visual feedback when level
    const currentlyLevel = Math.round(x) == 0 && Math.round(y) == 0;
    if (currentlyLevel) {
        bubble.classList.replace('bg-cyan-500', 'bg-green-500');
        if (!isLevel) {
            playLevelSound();
        }
    } else {
        bubble.classList.replace('bg-green-500', 'bg-cyan-500');
    }
    isLevel = currentlyLevel;
}

zeroBtn.addEventListener('click', () => {
    if (isMeasuring) {
        pitchOffset = lastPitch;
        rollOffset = lastRoll;
    } else {
        // Show a zeroed readout now; the first reading sets the real offsets.
        lastPitch = pitchOffset = 0;
        lastRoll = rollOffset = 0;
        hasReading = true;
        zeroOnStart = true;
    }
    renderReadout();
});

startBtn.addEventListener('click', async () => {
    // Request permission for iOS 13+ devices
    pitchVal.classList.remove('text-cyan-400');
    rollVal.classList.remove('text-cyan-400');
    
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
            const permission = await DeviceOrientationEvent.requestPermission();
            if (permission === 'granted') {
                window.addEventListener('deviceorientation', handleOrientation);
                startBtn.classList.add('hidden');
                stopBtn.classList.remove('hidden');
                isMeasuring = true;
                
            }
        } catch (err) {
            console.error("Permission denied");
        }
    } else {
        // Non-iOS or older devices
        window.addEventListener('deviceorientation', handleOrientation);
        startBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
        isMeasuring = true;
    }
});

stopBtn.addEventListener('click', ()=>{
    window.removeEventListener('deviceorientation', handleOrientation);
    startBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
    pitchVal.classList.add('text-cyan-400');
    rollVal.classList.add('text-cyan-400');
    isMeasuring = false;
    zeroOnStart = false;
});

settingsBtn.addEventListener('click', () => {
    settingsPanel.classList.remove('hidden');
});

closeSettingsBtn.addEventListener('click', () => {
    settingsPanel.classList.add('hidden');
});

percentToggle.addEventListener('click', () => {
    setUnit(currentUnit === 'degrees' ? 'percent' : 'degrees');
});

audioToggle.addEventListener('click', () => {
    isAudioEnabled = !isAudioEnabled;
    const span = audioToggle.querySelector('span');
    if (isAudioEnabled) {
        audioToggle.classList.remove('bg-slate-700');
        audioToggle.classList.add('bg-cyan-600');
        span.classList.add('translate-x-6');
    } else {
        audioToggle.classList.remove('bg-cyan-600');
        audioToggle.classList.add('bg-slate-700');
        span.classList.remove('translate-x-6');
    }
});

// FAQ Accordion functionality
const faqQuestions = document.querySelectorAll('.faq-question');
faqQuestions.forEach(question => {
    question.addEventListener('click', () => {
        const faqItem = question.parentElement;
        const isActive = faqItem.classList.contains('active');

        // Close all other FAQ items
        document.querySelectorAll('.faq-item').forEach(item => {
            item.classList.remove('active');
        });

        // Toggle current item if it wasn't already open
        if (!isActive) {
            faqItem.classList.add('active');
        }
    });
});


document.addEventListener("DOMContentLoaded", () => {
    const dropdownWrapper = document.querySelector(".dropdown-wrapper");

    if (dropdownWrapper) {
        dropdownWrapper.addEventListener("click", (event) => {
            // We only want to toggle if the click is on the trigger itself,
            // not on the links inside the dropdown content.
            if (event.target.classList.contains("dropdown-trigger")) {
                dropdownWrapper.classList.toggle("active");
            }
        });

        // Close dropdown when clicking outside of it
        window.addEventListener("click", (event) => {
            // Check if the wrapper is active and the click is outside the wrapper
            if (dropdownWrapper.classList.contains("active") && !dropdownWrapper.contains(event.target)) {
                dropdownWrapper.classList.remove("active");
            }
        });
    }
});

// Restore the saved unit preference.
try {
    const savedUnit = localStorage.getItem('unit');
    setUnit(savedUnit === 'percent' ? 'percent' : 'degrees');
} catch (e) {
    setUnit('degrees');
}
