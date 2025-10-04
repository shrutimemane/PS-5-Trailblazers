const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const COLOR_MAP = {
  C1: { name: 'White', hex: '#FFFFFF' },
  C2: { name: 'Dark Gray', hex: '#4B5563' },
  C3: { name: 'Red', hex: '#EF4444' },
  C4: { name: 'Blue', hex: '#3B82F6' },
  C5: { name: 'Green', hex: '#22C55E' },
  C6: { name: 'Yellow', hex: '#FACC15' },
  C7: { name: 'Orange', hex: '#F97316' },
  C8: { name: 'Purple', hex: '#A855F7' },
  C9: { name: 'Pink', hex: '#EC4899' },
  C10: { name: 'Teal', hex: '#14B8A6' },
  C11: { name: 'Amber', hex: '#F59E0B' },
  C12: { name: 'Cyan', hex: '#06B6D4' }
};

const COLOR_DISTRIBUTION = [
  { color: 'C1', count: 25 },
  { color: 'C2', count: 20 },
  { color: 'C3', count: 15 },
  { color: 'C4', count: 15 },
  { color: 'C5', count: 12 },
  { color: 'C6', count: 8 },
  { color: 'C7', count: 7 },
  { color: 'C8', count: 6 },
  { color: 'C9', count: 4 },
  { color: 'C10', count: 3 },
  { color: 'C11', count: 3 },
  { color: 'C12', count: 2 }
];

class ColorSequencingSimulator {
  constructor() {
    this.reset();
  }

  reset(customCarCount = null) {
    this.isRunning = false;
    this.isPaused = false;
    this.totalCarsProcessed = 0;
    this.processedThisHour = 0;
    this.hourStartTime = Date.now();
    this.recentSequence = [];

    // Dynamic car buffer
    this.carBuffer = [];
    if (customCarCount) {
      for (let i = 0; i < customCarCount; i++) {
        const color = COLOR_DISTRIBUTION[i % COLOR_DISTRIBUTION.length].color;
        this.carBuffer.push(color);
      }
      this.totalCarsToProcess = customCarCount; // limit processing
    } else {
      COLOR_DISTRIBUTION.forEach(({ color, count }) => {
        for (let i = 0; i < count; i++) {
          this.carBuffer.push(color);
        }
      });
      this.totalCarsToProcess = this.carBuffer.length;
    }

    this.shuffleArray(this.carBuffer);

    this.ovens = {
      O1: { status: 'active', lastToggle: Date.now() },
      O2: { status: 'active', lastToggle: Date.now() }
    };

    this.lines = {
      L1: { status: 'active', cars: [], capacity: 14, oven: 'O1', lastBreakdown: 0 },
      L2: { status: 'active', cars: [], capacity: 14, oven: 'O1', lastBreakdown: 0 },
      L3: { status: 'active', cars: [], capacity: 14, oven: 'O1', lastBreakdown: 0 },
      L4: { status: 'active', cars: [], capacity: 14, oven: 'O1', lastBreakdown: 0 },
      L5: { status: 'active', cars: [], capacity: 16, oven: 'O2', lastBreakdown: 0 },
      L6: { status: 'active', cars: [], capacity: 16, oven: 'O2', lastBreakdown: 0 },
      L7: { status: 'active', cars: [], capacity: 16, oven: 'O2', lastBreakdown: 0 },
      L8: { status: 'active', cars: [], capacity: 16, oven: 'O2', lastBreakdown: 0 },
      L9: { status: 'active', cars: [], capacity: 16, oven: 'O2', lastBreakdown: 0 }
    };

    this.mainLine = {
      feedingFrom: null,
      currentCar: null
    };

    this.lastFedLine = null;
    this.activeAlerts = 0;
  }

  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  start() { this.isRunning = true; this.isPaused = false; }
  pause() { this.isPaused = true; }

  // ----------------------
  // Core logic unchanged
  // ----------------------
  simulateBreakdown() { /* ...existing logic... */ }
  getAvailableLines(ovenId) { /* ...existing logic... */ }
  findBestLine(color, ovenId) { /* ...existing logic... */ }

  processIncomingCars() {
    if (this.carBuffer.length === 0) return;

    // Stop processing if totalCarsProcessed reached user limit
    if (this.totalCarsProcessed >= this.totalCarsToProcess) {
      this.isRunning = false;
      return;
    }

    const carsToProcess = Math.min(2, this.carBuffer.length);

    for (let i = 0; i < carsToProcess; i++) {
      const car = this.carBuffer.shift();

      const ovenId = Math.random() < 0.5 ? 'O1' : 'O2';
      const lineId = this.findBestLine(car, ovenId);

      if (!lineId) {
        const alternateOven = ovenId === 'O1' ? 'O2' : 'O1';
        const alternateLineId = this.findBestLine(car, alternateOven);

        if (alternateLineId) {
          this.lines[alternateLineId].cars.push(car);
        } else {
          this.carBuffer.unshift(car);
          this.activeAlerts++;
        }
      } else {
        this.lines[lineId].cars.push(car);
      }
    }

    Object.keys(this.lines).forEach(lineId => {
      const line = this.lines[lineId];
      if (line.cars.length >= line.capacity) line.status = 'full';
      else if (line.status === 'full') line.status = 'active';
    });
  }

  selectNextLine() { /* ...existing logic... */ }
  processMainLine() { /* ...existing logic... */ }

  tick() {
    if (!this.isRunning || this.isPaused) return;

    // Stop tick if processed enough cars
    if (this.totalCarsProcessed >= this.totalCarsToProcess) {
      this.isRunning = false;
      return;
    }

    if (Math.random() < 0.02) this.simulateBreakdown();
    this.processIncomingCars();
    this.processMainLine();

    const hourElapsed = (Date.now() - this.hourStartTime) / 1000 / 3600;
    if (hourElapsed >= 1) {
      this.processedThisHour = 0;
      this.hourStartTime = Date.now();
    }

    this.activeAlerts = 0;
    Object.values(this.lines).forEach(line => {
      if (line.status === 'full' || line.status === 'unavailable') this.activeAlerts++;
    });
  }

  getStatus() { /* ...existing logic... */ }
}

// ----------------------

const simulator = new ColorSequencingSimulator();

setInterval(() => { simulator.tick(); }, 500);

app.get('/api/live_status', (req, res) => { res.json(simulator.getStatus()); });
app.post('/api/start', (req, res) => { simulator.start(); res.json({ success: true }); });
app.post('/api/pause', (req, res) => { simulator.pause(); res.json({ success: true }); });
app.post('/api/reset', (req, res) => { simulator.reset(); res.json({ success: true }); });
app.get('/api/colors', (req, res) => { res.json(COLOR_MAP); });

// NEW endpoint: dynamic car selection
app.post('/api/select-cars', (req, res) => {
  const { numberOfCars } = req.body;
  if (!numberOfCars || numberOfCars < 1)
    return res.status(400).json({ error: 'Invalid number of cars' });

  simulator.reset(numberOfCars); // reset simulator with exact number
  res.json({ success: true, message: `Simulator initialized with ${numberOfCars} cars.` });
});

const PORT = 3001;
app.listen(PORT, () => { console.log(`Backend server running on http://localhost:${PORT}`); });
