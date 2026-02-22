class AudioVisualizer {
    constructor() {
        // Canvas
        this.canvas = document.getElementById('visualizer');
        this.ctx = this.canvas.getContext('2d');
        this.rect = null;
        this.centerX = null;
        this.centerY = null;
        this.initX = null;
        this.initY = null;
        this.centDistX =  null;
        this.centDisty =  null;   
        this.mouseX = null;
        this.mouseY = null;
        this.distanceFromCenter = null;
        this.maxDist = null;

        // Audio
        this.audioContext = null;
        this.analyser = null;
        this.dataArray = null;

        //osc
        
        this.osc1 = null;
        this.osc2 = null;
        this.subOsc = null;

        this.lfo = null;
        this.lfoGain = null;

        //filter
        this.filterVal = null;
        this.filterUpdate = null
        

        //panner
        this.gainNode = null;
        this.pannerX = null;
        this.pannerY = null;
        this.pannerZ = null;
        this.pannerGain = null;

        // State
        this.isPlaying = false;
        this.animationId = null;

        // Mouse normalized values
        this.normalizedX = 0;
        this.normalizedY = 0;


        // Performance tracking
        this.lastFrameTime = 0;
        this.fps = 60;
        this.currentDetailLevel = 1;

        this.FPS_THRESHOLD = 45;
        this.FPS_RECOVERY = 55;
        this.MIN_DETAIL = 0.25;
        this.MAX_DETAIL = 1;

        this.resizeCanvas();
        this.bindUI();
    }

    bindUI() {
        window.addEventListener('resize', () => this.resizeCanvas());
        document.getElementById('startButton').addEventListener('click', () => this.start());
        document.getElementById('stopButton').addEventListener('click', () => this.stop());
        document.getElementById('oscillatorType').addEventListener('change', e => this.updateOscType(e.target.value));
        document.getElementById('lfoType').addEventListener('change', e => this.updateLFOType(e.target.value));
        document.getElementById('distanceModel').addEventListener('change', (e) => this.updateDistanceModel(e.target.value));
        
        document.getElementById('Volume').addEventListener('input', (e) => this.updateVolume(e.target.value));
        document.getElementById('staticLfoFrequency').addEventListener('input', (e) => this.updateLFOFrequency(e.target.value));
        document.getElementById('maxDistance').addEventListener('input', (e) => this.updateMaxDistance(e.target.value));
        document.getElementById('rolloffFactor').addEventListener('input', (e) => this.updateRolloffFactor(e.target.value));
        document.getElementById('innerAngle').addEventListener('input', (e) => this.updateInnerAngle(e.target.value));
        document.getElementById('outerAngle').addEventListener('input', (e) => this.updateOuterAngle(e.target.value));
        document.getElementById('panningModel').addEventListener('change', (e) => this.updatePanningModel(e.target.value));
        document.getElementById('refDistance').addEventListener('input', (e) => this.updateRefDistance(e.target.value));
        document.getElementById('coneOuterGain').addEventListener('input', (e) => this.updateConeOuterGain(e.target.value));
        document.getElementById('pannerOrientationX').addEventListener('input', (e) => this.updatePannerOrientation('X', e.target.value));
        document.getElementById('pannerOrientationY').addEventListener('input', (e) => this.updatePannerOrientation('Y', e.target.value));
        document.getElementById('pannerOrientationZ').addEventListener('input', (e) => this.updatePannerOrientation('Z', e.target.value));

        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', (e) => this.handleMouseUp(e));

        // Listener controls
        document.getElementById('listenerX').addEventListener('input', e => this.updateListenerPosition('X', e.target.value));
        document.getElementById('listenerY').addEventListener('input', e => this.updateListenerPosition('Y', e.target.value));
        document.getElementById('listenerZ').addEventListener('input', e => this.updateListenerPosition('Z', e.target.value));
        document.getElementById('listenerForwardX').addEventListener('input', e => this.updateListenerOrientation('Forward', 'X', e.target.value));
        document.getElementById('listenerForwardY').addEventListener('input', e => this.updateListenerOrientation('Forward', 'Y', e.target.value));
        document.getElementById('listenerForwardZ').addEventListener('input', e => this.updateListenerOrientation('Forward', 'Z', e.target.value));
        document.getElementById('listenerUpX').addEventListener('input', e => this.updateListenerOrientation('Up', 'X', e.target.value));
        document.getElementById('listenerUpY').addEventListener('input', e => this.updateListenerOrientation('Up', 'Y', e.target.value));
        document.getElementById('listenerUpZ').addEventListener('input', e => this.updateListenerOrientation('Up', 'Z', e.target.value));
    }
        resizeCanvas() {
        this.canvas.width = window.innerWidth * 0.8;
        this.canvas.height = window.innerHeight * 0.8;
    }

    /* ===============================
       Setup
    =============================== */

       
    

    /* ===============================
       Audio Creation
    =======bindUI======================== */

    createAudioGraph() {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.audioContext = new AudioContext();

        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

        // Oscillators
        this.osc1 = this.createOsc(440);
        this.osc2 = this.createOsc(220);
        this.subOsc = this.createOsc(32, 'sine');

        // Filter
        this.lpf = this.audioContext.createBiquadFilter();
        this.lpf.type = 'lowpass';
        this.lpf.frequency.value = 2000;
        this.lpf.Q.value = 1.25;

        // LFO
        this.lfo = this.createOsc(4);
        this.lfoGain = this.audioContext.createGain();
        this.lfoGain.gain.value = 2000;

        // Gain
        this.gainNode = this.audioContext.createGain();
        this.gainNode.gain.value = 1;

        // Panner
        this.panner = this.audioContext.createPanner();
        this.panner.panningModel = document.getElementById('panningModel').value;
        this.panner.distanceModel = document.getElementById('distanceModel').value;
        this.panner.refDistance = parseFloat(document.getElementById('refDistance').value);
        this.panner.maxDistance = parseFloat(document.getElementById('maxDistance').value);
        this.panner.rolloffFactor = parseFloat(document.getElementById('rolloffFactor').value);
        this.panner.coneInnerAngle = parseFloat(document.getElementById('innerAngle').value);
        this.panner.coneOuterAngle = parseFloat(document.getElementById('outerAngle').value);
        this.panner.coneOuterGain = parseFloat(document.getElementById('coneOuterGain').value);
        this.panner.orientationX.value = parseFloat(document.getElementById('pannerOrientationX').value);
        this.panner.orientationY.value = parseFloat(document.getElementById('pannerOrientationY').value);
        this.panner.orientationZ.value = parseFloat(document.getElementById('pannerOrientationZ').value);

        this.pannerGain = this.audioContext.createGain();

        // Listener
        const listener = this.audioContext.listener;
        if (listener.positionX) { // Modern API with AudioParams
            listener.positionX.value = parseFloat(document.getElementById('listenerX').value);
            listener.positionY.value = parseFloat(document.getElementById('listenerY').value);
            listener.positionZ.value = parseFloat(document.getElementById('listenerZ').value);
            listener.forwardX.value = parseFloat(document.getElementById('listenerForwardX').value);
            listener.forwardY.value = parseFloat(document.getElementById('listenerForwardY').value);
            listener.forwardZ.value = parseFloat(document.getElementById('listenerForwardZ').value);
            listener.upX.value = parseFloat(document.getElementById('listenerUpX').value);
            listener.upY.value = parseFloat(document.getElementById('listenerUpY').value);
            listener.upZ.value = parseFloat(document.getElementById('listenerUpZ').value);
        }

        this.connectGraph();
    }

    createOsc(freq, type = null) {
        const osc = this.audioContext.createOscillator();
        osc.frequency.value = freq;
        if (type) osc.type = type;
        osc.start();
        return osc;
    }

    filterUpdate() {
        const minFreq = 200;
        const maxFreq = 5000;
        this.filterVal = minFreq + (Math.abs(this.normalizedX) * maxFreq);
    }

    connectGraph() {
        this.lfo.connect(this.lfoGain);
        this.lfoGain.connect(this.lpf.frequency);

        this.osc1.connect(this.lpf);
        this.osc2.connect(this.lpf);
        this.subOsc.connect(this.lpf);

        this.lpf.connect(this.gainNode);
        this.gainNode.connect(this.panner);
        this.panner.connect(this.pannerGain);
        this.pannerGain.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
    }

    /* ===============================
       Interaction
    =============================== */


    handleMouseMove(e) {
        //handlevals

        this.rect = this.canvas.getBoundingClientRect();
        let x = e.clientX - this.rect.right;
        let y = e.clientY - this.rect.bottom;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;
        this.distanceFromCenter = {
            x: x - this.centerX,
            y: y - this.centerY
        }
        (this.distanceFromCenter.x / this.centerX) > 0 ? this.normalizedX = -1 : this.normalizedX = 1
        (this.distanceFromCenter.y / this.centerY) > 0 ? this.normalizedy = -1 : this.normalizedy = 1
        this.maxDist = Math.max(this.canvas.width, this.canvas.height) / 2
        console.log(this.maxDist,
            'normalized',
            this.normalizedX,
this.normalizedY,
'center',
this.centerX,
this.centery,
this.mouseX,
this.mouseY,
this.distanceFromCenter)

        if (!this.isPlaying) return;
        
        const maxDist = this.panner.maxDistance;
        this.panner.positionX.setTargetAtTime(this.normalizedX * maxDist, this.audioContext.currentTime, 0.1);
        this.panner.positionY.setTargetAtTime(this.normalizedY * maxDist, this.audioContext.currentTime, 0.1);

        this.filterUpdate();
        this.lpf.frequency.setTargetAtTime(this.filterVal, this.audioContext.currentTime, 0.1);

        const lfoFreq = 0.5 + Math.abs(this.normalizedY) * 7.5;
        this.lfo.frequency.setTargetAtTime(lfoFreq, this.audioContext.currentTime, 0.1);

        this.lfoGain.gain.setTargetAtTime(
            1 + Math.abs(this.normalizedY) * 100,
            this.audioContext.currentTime,
            0.1
        );
    }

    handleMouseDown(e) {
        if (!this.isPlaying) return;

        this.rect = this.canvas.getBoundingClientRect();
        
        this.mouseX = e.clientX - this.rect.left;
        this.mouseY =  e.clientY - this.rect.top
        const x = e.clientX - this.rect.left;
        const y = e.clientY - this.rect.top;
        this.centerX = this.canvas.width / 2;
        this.centerY = this.canvas.height / 2;
        const maxDist = Math.max(this.canvas.width, this.canvas.height) / 2;
        this.panX = (x - this.centerX) / this.centerX;
        this.panY = (y - this.centerY) / this.centerY;

        this.panner.orientationX.value = this.panX;
        this.panner.positionZ.setTargetAtTime( -(this.panY * maxDist), 0.1);
        this.panner.positionY.value.setTargetAtTime( this.panY * maxDist, 0.1)

        this.panner.positionX.value.setTargetAtTime( this.panX * maxDist, 0.1);
        this.panner.positionY.value.setTargetAtTime( this.panY * maxDist, 0.1)



// Map normalized values to frequency ranges with exponential scaling
        // Oscillator frequency: 55Hz to 880Hz (sub-bass to mid-bass range)
        const baseFreq = 55;
        const freqRange = 825;
        const oscillatorFrequency = baseFreq + (Math.pow(Math.abs(this.normalizedX), 2) * freqRange);
        const oscillatorFrequency2 = oscillatorFrequency / 2;
        this.oscillator.frequency.setTargetAtTime(oscillatorFrequency, this.audioContext.currentTime, 0.1);
        this.oscillator2.frequency.setTargetAtTime(oscillatorFrequency2, this.audioContext.currentTime, 0.1);

    }
    handleMouseUp(e){

    }

    /* ===============================
       Updates
    =============================== */

    updateOscType(type) {
        if (this.osc1) this.osc1.type = type;
        if (this.osc2) this.osc2.type = type;
    }

    updateLFOType(type) {
        if (this.lfo) this.lfo.type = type;
    }

    updateVolume(val) {
        if (this.gainNode) {
            this.gainNode.gain.setTargetAtTime(parseFloat(val), this.audioContext.currentTime, 0.01);
        }
        document.getElementById('VolVal').textContent = val;
    }

    updateLFOFrequency(val) {
        if (this.lfo) {
            this.lfo.frequency.setTargetAtTime(parseFloat(val), this.audioContext.currentTime, 0.01);
        }
        document.getElementById('staticLfoFrequencyValue').textContent = val;
    }

    updateDistanceModel(val) {
        if (this.panner) {
            this.panner.distanceModel = val;
        }
    }

    updateMaxDistance(e) {
        if (this.panner) {
            this.panner.maxDistance = parseFloat(e);
        }
        document.getElementById('maxDistanceValue').textContent = e;
    }

    updateRolloffFactor(e) {
        if (this.panner) {
            this.panner.rolloffFactor = parseFloat(e);
        }
        document.getElementById('rolloffFactorValue').textContent = e;
    }
    updateInnerAngle(e) {
        if (this.panner) {
            this.panner.coneInnerAngle = parseFloat(e);
        }
        document.getElementById('innerVal').textContent = e;
    }

    updateOuterAngle(e) {
        if (this.panner) {
            this.panner.coneOuterAngle = parseFloat(e);
        }
        document.getElementById('outerVal').textContent = e;
    }

    updatePanningModel(val) {
        if (this.panner) {
            this.panner.panningModel = val;
        }
    }

    updateRefDistance(val) {
        if (this.panner) {
            this.panner.refDistance = parseFloat(val);
        }
        document.getElementById('refDistanceValue').textContent = val;
    }

    updateConeOuterGain(val) {
        if (this.panner) {
            this.panner.coneOuterGain = parseFloat(val);
        }
        document.getElementById('coneOuterGainValue').textContent = val;
    }

    updatePannerOrientation(axis, val) {
        const param = `orientation${axis}`;
        if (this.panner && this.panner[param]) {
            this.panner[param].setTargetAtTime(parseFloat(val), this.audioContext.currentTime, 0.01);
        }
        document.getElementById(`pannerOrientation${axis}Value`).textContent = val;
    }

    updateListenerPosition(axis, val) {
        const param = `position${axis}`;
        if (this.audioContext && this.audioContext.listener && this.audioContext.listener[param]) {
            this.audioContext.listener[param].setTargetAtTime(parseFloat(val), this.audioContext.currentTime, 0.01);
        }
        document.getElementById(`listener${axis}Value`).textContent = val;
    }

    updateListenerOrientation(direction, axis, val) {
        const param = `${direction.toLowerCase()}${axis}`;
        if (this.audioContext && this.audioContext.listener && this.audioContext.listener[param]) {
            this.audioContext.listener[param].setTargetAtTime(parseFloat(val), this.audioContext.currentTime, 0.01);
        }
        document.getElementById(`listener${direction}${axis}Value`).textContent = val;
    }

    /* ===============================
       Control
    =============================== */

    start() {

        if (this.isPlaying) return;

        this.createAudioGraph();
        this.isPlaying = true;
        this.animate();
    }

    stop() {
        if (!this.isPlaying) return;

        cancelAnimationFrame(this.animationId);

        [this.osc1, this.osc2, this.subOsc, this.lfo]
            .forEach(node => node && node.stop());

        this.audioContext.close();
        this.audioContext = null;
        this.isPlaying = false;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /* ===============================
       Animation
    =============================== */

    animate(timestamp = 0) {
        if (!this.isPlaying) return;

        this.trackFPS(timestamp);

        this.analyser.getByteFrequencyData(this.dataArray);

        this.ctx.fillStyle = 'rgba(0,0,0,0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawBars();
        this.drawOverlay();

        this.animationId = requestAnimationFrame(t => this.animate(t));
    }

    trackFPS(timestamp) {
        if (this.lastFrameTime) {
            const delta = timestamp - this.lastFrameTime;
            this.fps = 1000 / delta;

            if (this.fps < this.FPS_THRESHOLD)
                this.currentDetailLevel = Math.max(this.MIN_DETAIL, this.currentDetailLevel * 0.5);

            if (this.fps > this.FPS_RECOVERY)
                this.currentDetailLevel = Math.min(this.MAX_DETAIL, this.currentDetailLevel * 2);
        }
        this.lastFrameTime = timestamp;
    }

    drawBars() {
        const step = 4;
        const barWidth = (this.canvas.width / (this.dataArray.length / step)) * step;
        let x = 0;

        for (let i = 0; i < this.dataArray.length; i += step) {
            const height = (this.dataArray[i] / 255) * this.canvas.height;
            this.ctx.fillStyle = `hsl(${(i / this.dataArray.length) * 360},100%,50%)`;
            this.ctx.fillRect(x, this.canvas.height - height, barWidth, height);
            x += barWidth + 2;
        }
    }

    drawOverlay() {
        this.ctx.fillStyle = "#fff";
        this.ctx.font = "14px Arial";
        this.ctx.fillText(`FPS: ${Math.round(this.fps)}`, 20, 30);
        this.ctx.fillText(`X: ${Math.round(Math.abs(this.normalizedX) * 100)}%`, 20, 50);
        this.ctx.fillText(`Y: ${Math.round(Math.abs(this.normalizedY) * 100)}%`, 20, 70);
    }
}

/* ===============================
   Init
=============================== */

window.addEventListener('load', () => new AudioVisualizer());