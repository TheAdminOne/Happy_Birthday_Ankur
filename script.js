const scene = document.getElementById('scene');
const particleSystem = document.getElementById('particleSystem');

const particles = [];

function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

function createParticle() {
    const particle = document.createElement('span');
    particle.className = 'particle';

    const size = randomBetween(6, 30);
    const hue = randomBetween(0, 360);
    const alpha = randomBetween(0.55, 0.95);
    const x = randomBetween(0, window.innerWidth);
    const y = randomBetween(window.innerHeight * 0.7, window.innerHeight);
    const velocityX = randomBetween(-20, 20);
    const velocityY = randomBetween(-70, -120);
    const opacity = randomBetween(0.55, 0.95);
    const shape = Math.random() > 0.55 ? '50%' : `${randomBetween(10, 35)}%`;

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.background = `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), hsla(${hue}, 96%, ${randomBetween(58, 78)}%, ${alpha}) 55%)`;
    particle.style.opacity = opacity;
    particle.style.borderRadius = shape;
    particle.style.filter = `blur(${randomBetween(0.15, 1.1)}px)`;
    particle.style.boxShadow = `0 0 ${randomBetween(8, 18)}px rgba(255,255,255,0.18)`;
    particle.style.willChange = 'transform, opacity';

    particleSystem.appendChild(particle);

    particles.push({
        element: particle,
        x,
        y,
        velocityX,
        velocityY,
        size,
        alpha,
        lifespan: randomBetween(8500, 17000),
        age: 0,
        drift: randomBetween(-7, 7),
    });
}

function spawnInitialParticles() {
    for (let i = 0; i < 32; i += 1) {
        createParticle();
    }
}

function tweenPointer(value, target, strength) {
    return value + (target - value) * strength;
}

const pointer = { x: 0, y: 0 };
const pointerTarget = { x: 0, y: 0 };

function updatePointer(event) {
    pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2;
}

function resetPointer() {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
}

function updateScene() {
    pointer.x = tweenPointer(pointer.x, pointerTarget.x, 0.06);
    pointer.y = tweenPointer(pointer.y, pointerTarget.y, 0.06);
    scene.style.setProperty('--pointer-x', pointer.x * 24);
    scene.style.setProperty('--pointer-y', pointer.y * 24);
}

function animateParticles(delta) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
        const particle = particles[i];
        particle.age += delta;
        particle.x += particle.velocityX * (delta / 1000);
        particle.y += particle.velocityY * (delta / 1000);
        particle.x += particle.drift * (delta / 1000);
        const progress = particle.age / particle.lifespan;
        particle.element.style.transform = `translate(${particle.x}px, ${particle.y}px) scale(${1 - progress * 0.35})`;
        particle.element.style.opacity = `${particle.alpha * (1 - progress)}`;

        if (particle.y < -80 || particle.x < -100 || particle.x > window.innerWidth + 100 || progress >= 1) {
            particle.element.remove();
            particles.splice(i, 1);
        }
    }

    if (particles.length < 40) {
        createParticle();
    }
}

let lastFrame = performance.now();
function frame(now) {
    const delta = now - lastFrame;
    lastFrame = now;
    updateScene();
    animateParticles(delta);
    requestAnimationFrame(frame);
}

function initMotion() {
    spawnInitialParticles();
    window.addEventListener('mousemove', updatePointer);
    window.addEventListener('mouseleave', resetPointer);
    window.addEventListener('resize', () => {
        particles.forEach((particle) => {
            if (particle.x > window.innerWidth) particle.x = randomBetween(0, window.innerWidth);
        });
    });
    requestAnimationFrame(frame);
}

initMotion();

// ============ ATOMIC PHYSICS SYSTEM ============

const gravity = { x: 0, y: 40 };
let useOrientation = false;

function updateGravityFromMouse(event) {
    if (useOrientation) return;
    const nx = (event.clientX / window.innerWidth - 0.5) * 2;
    const ny = (event.clientY / window.innerHeight - 0.5) * 2;
    gravity.x = nx * 80;
    gravity.y = ny * 80;
}

function updateGravityFromOrientation(event) {
    if (event.gamma === null || event.beta === null) return;
    useOrientation = true;
    const tiltX = Math.max(-30, Math.min(30, event.gamma));
    const tiltY = Math.max(-30, Math.min(30, event.beta - 45));
    gravity.x = tiltX * 2.5;
    gravity.y = tiltY * 2.5;
}

window.addEventListener('mousemove', updateGravityFromMouse);
window.addEventListener('deviceorientation', updateGravityFromOrientation, true);

class Atom {
    constructor(element, index) {
        this.element = element;
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
        this.vx = (Math.random() - 0.5) * 120;
        this.vy = (Math.random() - 0.5) * 120;
        this.ax = 0;
        this.ay = 0;
        this.mass = 1;
        this.radius = 60; // collision radius
        this.index = index;
        this.baseSpeed = 80; // continuous movement speed
        this.update();
    }

    applyForce(fx, fy) {
        this.ax += fx / this.mass;
        this.ay += fy / this.mass;
    }

    maintainContinuousMotion() {
        const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (currentSpeed < this.baseSpeed && currentSpeed > 0.1) {
            const speedBoost = (this.baseSpeed - currentSpeed) * 1.8;
            const angle = Math.atan2(this.vy, this.vx);
            this.applyForce(
                Math.cos(angle) * speedBoost,
                Math.sin(angle) * speedBoost
            );
        }
    }

    applyBrownianMotion() {
        this.applyForce(
            (Math.random() - 0.5) * 40,
            (Math.random() - 0.5) * 40
        );
    }

    applyGravity() {
        this.applyForce(gravity.x, gravity.y);
    }

    checkBounds() {
        const imageSize = 120;
        const half = imageSize / 2;
        const bounce = 0.88;

        if (this.x - half < 0) {
            this.x = half;
            this.vx = Math.abs(this.vx) * bounce;
        }
        if (this.x + half > window.innerWidth) {
            this.x = window.innerWidth - half;
            this.vx = -Math.abs(this.vx) * bounce;
        }
        if (this.y - half < 0) {
            this.y = half;
            this.vy = Math.abs(this.vy) * bounce;
        }
        if (this.y + half > window.innerHeight) {
            this.y = window.innerHeight - half;
            this.vy = -Math.abs(this.vy) * bounce;
        }
    }

    update(dt = 0.016) {
        this.applyGravity();
        this.maintainContinuousMotion();

        const maxVel = 240;
        this.vx = Math.max(-maxVel, Math.min(maxVel, this.vx));
        this.vy = Math.max(-maxVel, Math.min(maxVel, this.vy));

        this.vx *= 0.993;
        this.vy *= 0.993;

        this.vx += this.ax * dt;
        this.vy += this.ay * dt;

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.ax = 0;
        this.ay = 0;

        if (Math.random() < 0.08) {
            this.applyBrownianMotion();
        }

        this.checkBounds();
        const rotation = this.vx / 16;
        this.element.style.transform = `translate(${this.x - 60}px, ${this.y - 60}px) rotate(${rotation}deg)`;
    }

    repelFrom(otherAtom) {
        const dx = this.x - otherAtom.x;
        const dy = this.y - otherAtom.y;
        const distSq = dx * dx + dy * dy;
        const minDist = this.radius + otherAtom.radius;
        const minDistSq = minDist * minDist;

        if (distSq < minDistSq && distSq > 0) {
            const dist = Math.sqrt(distSq);
            const overlap = minDist - dist;
            const repulsionStrength = 18000 * overlap;
            const fx = (dx / dist) * repulsionStrength;
            const fy = (dy / dist) * repulsionStrength;

            this.applyForce(fx, fy);
            otherAtom.applyForce(-fx, -fy);

            const vx = otherAtom.vx - this.vx;
            const vy = otherAtom.vy - this.vy;
            const dot = vx * (dx / dist) + vy * (dy / dist);

            if (dot < 0) {
                this.vx -= dot * (dx / dist) * 0.5;
                this.vy -= dot * (dy / dist) * 0.5;
                otherAtom.vx += dot * (dx / dist) * 0.5;
                otherAtom.vy += dot * (dy / dist) * 0.5;
            }
        }
    }
}

// Initialize atoms
const atoms = [];
const atomElements = document.querySelectorAll('.floating-image');

atomElements.forEach((element, index) => {
    atoms.push(new Atom(element, index));
});

// Animation loop for physics
function updateAtoms() {
    // Update each atom
    atoms.forEach(atom => {
        atom.update(0.016);
    });

    // Check collisions and repulsions between all atoms
    for (let i = 0; i < atoms.length; i++) {
        for (let j = i + 1; j < atoms.length; j++) {
            atoms[i].repelFrom(atoms[j]);
        }
    }

    requestAnimationFrame(updateAtoms);
}

// Start atomic physics
updateAtoms();

// Reveal system button behavior
const openButton = document.getElementById('openButton');
const closeButton = document.getElementById('closeButton');

openButton.addEventListener('click', () => {
    scene.classList.remove('system-closed');
    scene.classList.add('opened');
});

closeButton.addEventListener('click', () => {
    scene.classList.add('system-closed');
    scene.classList.remove('opened');
});

// Update atom positions on window resize
window.addEventListener('resize', () => {
    atoms.forEach(atom => {
        if (atom.x > window.innerWidth) {
            atom.x = window.innerWidth - 100;
        }
        if (atom.y > window.innerHeight) {
            atom.y = window.innerHeight - 100;
        }
    });
});
