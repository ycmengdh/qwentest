// 游戏配置
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
    null,
    '#FF0D72', // T - 紫红
    '#0DC2FF', // I - 青色
    '#0DFF72', // S - 绿色
    '#F538FF', // Z - 粉红
    '#FF8E0D', // L - 橙色
    '#FFE138', // O - 黄色
    '#3877FF'  // J - 蓝色
];

// 方块形状定义
const SHAPES = [
    null,
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]], // T
    [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]], // I
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]], // S
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]], // Z
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]], // L
    [[1, 1], [1, 1]], // O
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]]  // J
];

// 音频上下文
let audioContext = null;

// 初始化音频上下文
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

// 播放音效
function playSound(type) {
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    switch(type) {
        case 'move':
            oscillator.frequency.value = 200;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
            break;
            
        case 'rotate':
            oscillator.frequency.value = 300;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.15);
            break;
            
        case 'drop':
            oscillator.frequency.value = 150;
            oscillator.type = 'square';
            gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
            break;
            
        case 'clear':
            // 播放一个欢快的音效序列
            const notes = [523.25, 659.25, 783.99, 1046.50];
            notes.forEach((freq, index) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.value = freq;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.2, audioContext.currentTime + index * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.1 + 0.2);
                osc.start(audioContext.currentTime + index * 0.1);
                osc.stop(audioContext.currentTime + index * 0.1 + 0.2);
            });
            break;
            
        case 'gameover':
            oscillator.frequency.value = 200;
            oscillator.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
            oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 1);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 1);
            break;
            
        case 'levelup':
            const levelNotes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
            levelNotes.forEach((freq, index) => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.connect(gain);
                gain.connect(audioContext.destination);
                osc.frequency.value = freq;
                osc.type = 'sine';
                gain.gain.setValueAtTime(0.2, audioContext.currentTime + index * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.08 + 0.15);
                osc.start(audioContext.currentTime + index * 0.08);
                osc.stop(audioContext.currentTime + index * 0.08 + 0.15);
            });
            break;
    }
}

// 游戏状态
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.board = [];
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.gameOver = false;
        this.paused = false;
        this.started = false;
        
        this.currentPiece = null;
        this.nextPiece = null;
        
        this.dropInterval = 1000;
        this.lastDrop = 0;
        this.animationId = null;
        
        this.init();
        this.setupEventListeners();
    }
    
    init() {
        // 初始化游戏板
        this.board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
        
        // 重置分数
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.gameOver = false;
        this.paused = false;
        
        // 更新显示
        this.updateScore();
        this.updateLevel();
        this.updateLines();
        
        // 生成新方块
        this.currentPiece = this.createPiece();
        this.nextPiece = this.createPiece();
        
        // 绘制
        this.draw();
        this.drawNext();
    }
    
    createPiece() {
        const type = Math.floor(Math.random() * 7) + 1;
        const shape = SHAPES[type].map(row => [...row]);
        const color = COLORS[type];
        
        return {
            type: type,
            shape: shape,
            color: color,
            x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
            y: 0
        };
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
    }
    
    handleKeyPress(e) {
        if (!this.started || this.gameOver) return;
        
        switch(e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                if (!this.paused) this.move(-1, 0);
                break;
            case 'ArrowRight':
                e.preventDefault();
                if (!this.paused) this.move(1, 0);
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (!this.paused) this.move(0, 1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (!this.paused) this.rotate();
                break;
            case ' ':
                e.preventDefault();
                if (!this.paused) this.hardDrop();
                break;
            case 'p':
            case 'P':
                e.preventDefault();
                this.togglePause();
                break;
        }
    }
    
    move(dx, dy) {
        if (this.canMove(this.currentPiece, dx, dy)) {
            this.currentPiece.x += dx;
            this.currentPiece.y += dy;
            playSound('move');
            this.draw();
            return true;
        }
        return false;
    }
    
    rotate() {
        const originalShape = this.currentPiece.shape;
        const rotated = this.rotateShape(originalShape);
        
        // 尝试旋转，如果不行则尝试墙踢
        const originalX = this.currentPiece.x;
        this.currentPiece.shape = rotated;
        
        if (!this.canMove(this.currentPiece, 0, 0)) {
            // 尝试向左踢墙
            if (this.canMove(this.currentPiece, -1, 0)) {
                this.currentPiece.x -= 1;
            } else if (this.canMove(this.currentPiece, -2, 0)) {
                this.currentPiece.x -= 2;
            } else if (this.canMove(this.currentPiece, 1, 0)) {
                this.currentPiece.x += 1;
            } else if (this.canMove(this.currentPiece, 2, 0)) {
                this.currentPiece.x += 2;
            } else {
                // 无法旋转，恢复原状
                this.currentPiece.shape = originalShape;
                this.currentPiece.x = originalX;
                return;
            }
        }
        
        playSound('rotate');
        this.draw();
    }
    
    rotateShape(shape) {
        const rows = shape.length;
        const cols = shape[0].length;
        const rotated = Array(cols).fill().map(() => Array(rows).fill(0));
        
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                rotated[c][rows - 1 - r] = shape[r][c];
            }
        }
        
        return rotated;
    }
    
    canMove(piece, dx, dy) {
        for (let r = 0; r < piece.shape.length; r++) {
            for (let c = 0; c < piece.shape[r].length; c++) {
                if (piece.shape[r][c]) {
                    const newX = piece.x + c + dx;
                    const newY = piece.y + r + dy;
                    
                    if (newX < 0 || newX >= COLS || newY >= ROWS) {
                        return false;
                    }
                    
                    if (newY >= 0 && this.board[newY][newX]) {
                        return false;
                    }
                }
            }
        }
        return true;
    }
    
    hardDrop() {
        let dropDistance = 0;
        while (this.canMove(this.currentPiece, 0, 1)) {
            this.currentPiece.y++;
            dropDistance++;
        }
        
        playSound('drop');
        this.lockPiece();
        this.updateScore(dropDistance * 2);
    }
    
    lockPiece() {
        for (let r = 0; r < this.currentPiece.shape.length; r++) {
            for (let c = 0; c < this.currentPiece.shape[r].length; c++) {
                if (this.currentPiece.shape[r][c]) {
                    const boardY = this.currentPiece.y + r;
                    const boardX = this.currentPiece.x + c;
                    
                    if (boardY < 0) {
                        this.endGame();
                        return;
                    }
                    
                    this.board[boardY][boardX] = this.currentPiece.type;
                }
            }
        }
        
        this.clearLines();
        this.spawnNewPiece();
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let r = ROWS - 1; r >= 0; r--) {
            if (this.board[r].every(cell => cell !== 0)) {
                linesCleared++;
                this.board.splice(r, 1);
                this.board.unshift(Array(COLS).fill(0));
                r++; // 重新检查当前行
            }
        }
        
        if (linesCleared > 0) {
            playSound('clear');
            
            // 计分规则
            const points = [0, 100, 300, 500, 800];
            this.updateScore(points[linesCleared] * this.level);
            
            this.lines += linesCleared;
            this.updateLines();
            
            // 升级
            const newLevel = Math.floor(this.lines / 10) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
                this.updateLevel();
                playSound('levelup');
            }
        }
    }
    
    spawnNewPiece() {
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.createPiece();
        
        if (!this.canMove(this.currentPiece, 0, 0)) {
            this.endGame();
        }
        
        this.drawNext();
        this.draw();
    }
    
    update() {
        if (!this.started || this.gameOver || this.paused) return;
        
        const now = Date.now();
        if (now - this.lastDrop > this.dropInterval) {
            if (!this.move(0, 1)) {
                this.lockPiece();
            }
            this.lastDrop = now;
        }
        
        this.draw();
        this.animationId = requestAnimationFrame(() => this.update());
    }
    
    draw() {
        // 清空画布
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        for (let r = 0; r <= ROWS; r++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, r * BLOCK_SIZE);
            this.ctx.lineTo(COLS * BLOCK_SIZE, r * BLOCK_SIZE);
            this.ctx.stroke();
        }
        for (let c = 0; c <= COLS; c++) {
            this.ctx.beginPath();
            this.ctx.moveTo(c * BLOCK_SIZE, 0);
            this.ctx.lineTo(c * BLOCK_SIZE, ROWS * BLOCK_SIZE);
            this.ctx.stroke();
        }
        
        // 绘制已固定的方块
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (this.board[r][c]) {
                    this.drawBlock(c, r, COLORS[this.board[r][c]]);
                }
            }
        }
        
        // 绘制当前方块
        if (this.currentPiece) {
            for (let r = 0; r < this.currentPiece.shape.length; r++) {
                for (let c = 0; c < this.currentPiece.shape[r].length; c++) {
                    if (this.currentPiece.shape[r][c]) {
                        this.drawBlock(
                            this.currentPiece.x + c,
                            this.currentPiece.y + r,
                            this.currentPiece.color
                        );
                    }
                }
            }
            
            // 绘制幽灵方块（预测落点）
            this.drawGhostPiece();
        }
    }
    
    drawGhostPiece() {
        let ghostY = this.currentPiece.y;
        while (this.canMove({ ...this.currentPiece, y: ghostY }, 0, 1)) {
            ghostY++;
        }
        
        this.ctx.globalAlpha = 0.3;
        for (let r = 0; r < this.currentPiece.shape.length; r++) {
            for (let c = 0; c < this.currentPiece.shape[r].length; c++) {
                if (this.currentPiece.shape[r][c]) {
                    this.drawBlock(
                        this.currentPiece.x + c,
                        ghostY + r,
                        this.currentPiece.color,
                        true
                    );
                }
            }
        }
        this.ctx.globalAlpha = 1;
    }
    
    drawBlock(x, y, color, isGhost = false) {
        const padding = 2;
        const size = BLOCK_SIZE - padding * 2;
        
        if (isGhost) {
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(
                x * BLOCK_SIZE + padding,
                y * BLOCK_SIZE + padding,
                size,
                size
            );
        } else {
            // 主色
            this.ctx.fillStyle = color;
            this.ctx.fillRect(
                x * BLOCK_SIZE + padding,
                y * BLOCK_SIZE + padding,
                size,
                size
            );
            
            // 高光
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.fillRect(
                x * BLOCK_SIZE + padding,
                y * BLOCK_SIZE + padding,
                size,
                size / 3
            );
            
            // 阴影
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(
                x * BLOCK_SIZE + padding,
                y * BLOCK_SIZE + padding + size * 2 / 3,
                size,
                size / 3
            );
        }
    }
    
    drawNext() {
        this.nextCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (this.nextPiece) {
            const blockSize = 25;
            const offsetX = (this.nextCanvas.width - this.nextPiece.shape[0].length * blockSize) / 2;
            const offsetY = (this.nextCanvas.height - this.nextPiece.shape.length * blockSize) / 2;
            
            for (let r = 0; r < this.nextPiece.shape.length; r++) {
                for (let c = 0; c < this.nextPiece.shape[r].length; c++) {
                    if (this.nextPiece.shape[r][c]) {
                        const padding = 2;
                        const size = blockSize - padding * 2;
                        
                        this.nextCtx.fillStyle = this.nextPiece.color;
                        this.nextCtx.fillRect(
                            offsetX + c * blockSize + padding,
                            offsetY + r * blockSize + padding,
                            size,
                            size
                        );
                        
                        // 高光
                        this.nextCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                        this.nextCtx.fillRect(
                            offsetX + c * blockSize + padding,
                            offsetY + r * blockSize + padding,
                            size,
                            size / 3
                        );
                    }
                }
            }
        }
    }
    
    updateScore(points) {
        if (points !== undefined) {
            this.score += points;
        }
        const scoreElement = document.getElementById('score');
        scoreElement.textContent = this.score;
        scoreElement.style.animation = 'none';
        scoreElement.offsetHeight; // 触发重绘
        scoreElement.style.animation = 'scorePulse 0.5s ease-out';
    }
    
    updateLevel() {
        const levelElement = document.getElementById('level');
        levelElement.textContent = this.level;
        levelElement.style.animation = 'none';
        levelElement.offsetHeight;
        levelElement.style.animation = 'scorePulse 0.5s ease-out';
    }
    
    updateLines() {
        const linesElement = document.getElementById('lines');
        linesElement.textContent = this.lines;
        linesElement.style.animation = 'none';
        linesElement.offsetHeight;
        linesElement.style.animation = 'scorePulse 0.5s ease-out';
    }
    
    togglePause() {
        this.paused = !this.paused;
        const pauseScreen = document.getElementById('pauseScreen');
        
        if (this.paused) {
            pauseScreen.classList.remove('hidden');
        } else {
            pauseScreen.classList.add('hidden');
            this.lastDrop = Date.now();
            this.update();
        }
    }
    
    start() {
        initAudio();
        this.started = true;
        document.getElementById('startScreen').classList.add('hidden');
        this.init();
        this.lastDrop = Date.now();
        this.update();
    }
    
    restart() {
        document.getElementById('gameOverScreen').classList.add('hidden');
        this.init();
        this.lastDrop = Date.now();
        this.update();
    }
    
    endGame() {
        this.gameOver = true;
        cancelAnimationFrame(this.animationId);
        playSound('gameover');
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }
}

// 启动游戏
const game = new Game();
