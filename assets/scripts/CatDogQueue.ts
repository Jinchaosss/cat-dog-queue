import { _decorator, Component, Node, UITransform, Graphics, Label, Color, Vec3, Size, view, Vec2, Rect, UIOpacity } from 'cc';
const { ccclass } = _decorator;

// Cell values
const EMPTY = 0;
const CAT = 1;
const DOG = 2;

// Constraint types
const CON_NONE = 0;
const CON_DIFF = 1; // x - must be different
const CON_SAME = 2; // = - must be same

interface LevelData {
    size: number;
    grid: number[][]; // pre-filled cells (0=empty, 1=cat, 2=dog)
    solution: number[][];
    hConstraints: number[][]; // horizontal constraints between col j and j+1
    vConstraints: number[][]; // vertical constraints between row i and i+1
}

@ccclass('CatDogQueue')
export class CatDogQueue extends Component {
    private levels: LevelData[] = [];
    private currentLevel = 0;
    private grid: number[][] = [];
    private locked: boolean[][] = [];
    private lives = 3;
    private gridSize = 6;
    private cellSize = 85;
    private gridStartX = 0;
    private gridStartY = 0;
    private gameNode!: Node;
    private gridGraphics!: Graphics;
    private uiGraphics!: Graphics;
    private cellLabels: Label[][] = [];
    private hConLabels: Label[][] = [];
    private vConLabels: Label[][] = [];
    private heartLabels: Label[] = [];
    private titleLabel!: Label;
    private messageLabel!: Label;
    private levelComplete = false;
    private gameOver = false;

    onLoad() {
        const ut = this.node.addComponent(UITransform);
        const visSize = view.getVisibleSize();
        ut.setContentSize(visSize.width, visSize.height);
        ut.setAnchorPoint(0.5, 0.5);

        this.initLevels();
        this.createUI();
        this.loadLevel(0);

        this.node.on(Node.EventType.TOUCH_START, this.onTouch, this);
    }

    private initLevels() {
        // Level 1: 6x6 easy
        this.levels.push({
            size: 6,
            grid: [
                [1, 0, 0, 0, 0, 2],
                [0, 0, 2, 0, 0, 0],
                [0, 0, 0, 0, 1, 0],
                [0, 1, 0, 0, 0, 0],
                [0, 0, 0, 1, 0, 0],
                [2, 0, 0, 0, 0, 1],
            ],
            solution: [
                [1, 2, 1, 2, 1, 2],
                [1, 1, 2, 2, 1, 2],
                [2, 1, 2, 1, 1, 2],
                [2, 1, 1, 2, 2, 1],
                [1, 2, 2, 1, 2, 1],
                [2, 1, 2, 1, 2, 1],
            ],
            hConstraints: [
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
            ],
            vConstraints: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
            ],
        });

        // Level 2: with constraints
        this.levels.push({
            size: 6,
            grid: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 2, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 1, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 1, 0, 0, 0, 0],
            ],
            solution: [
                [1, 1, 2, 1, 2, 2],
                [2, 1, 1, 2, 2, 1],
                [1, 2, 2, 1, 1, 2],
                [2, 2, 1, 2, 1, 1],
                [1, 2, 1, 1, 2, 2],
                [2, 1, 2, 2, 1, 1],
            ],
            hConstraints: [
                [0, 0, 0, 0, 0],
                [0, 0, 0, 1, 0],
                [0, 1, 0, 0, 0],
                [2, 0, 0, 0, 0],
                [0, 0, 0, 0, 2],
                [0, 0, 0, 0, 0],
            ],
            vConstraints: [
                [0, 0, 1, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 2, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
            ],
        });

        // Level 3
        this.levels.push({
            size: 6,
            grid: [
                [0, 0, 1, 0, 0, 0],
                [0, 0, 0, 0, 0, 2],
                [2, 0, 0, 0, 0, 0],
                [0, 0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0, 1],
                [0, 1, 0, 0, 0, 0],
            ],
            solution: [
                [2, 2, 1, 1, 2, 1],
                [1, 1, 2, 2, 1, 2],
                [2, 1, 1, 2, 1, 2],
                [1, 2, 2, 2, 1, 1],
                [2, 1, 2, 1, 2, 1],
                [1, 1, 2, 1, 2, 2],
            ],
            hConstraints: [
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 1, 0],
                [0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
            ],
            vConstraints: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
            ],
        });

        // Level 4: harder
        this.levels.push({
            size: 6,
            grid: [
                [0, 0, 0, 0, 1, 0],
                [0, 2, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 2, 0],
                [0, 1, 0, 0, 0, 0],
            ],
            solution: [
                [2, 1, 2, 2, 1, 1],
                [1, 2, 1, 1, 2, 2],
                [2, 2, 1, 2, 1, 1],
                [1, 1, 2, 1, 2, 2],
                [1, 2, 1, 2, 2, 1],
                [2, 1, 2, 1, 1, 2],
            ],
            hConstraints: [
                [0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 0, 0, 1, 0],
                [2, 0, 0, 0, 0],
                [0, 0, 0, 2, 0],
                [0, 0, 0, 0, 0],
            ],
            vConstraints: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 1, 0],
                [0, 0, 0, 0, 0, 0],
            ],
        });

        // Level 5: more constraints
        this.levels.push({
            size: 6,
            grid: [
                [0, 0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 1],
                [1, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 1, 0, 0, 0],
            ],
            solution: [
                [1, 2, 1, 2, 2, 1],
                [2, 1, 2, 1, 1, 2],
                [2, 2, 1, 1, 2, 1],
                [1, 1, 2, 2, 1, 2],
                [1, 2, 2, 1, 2, 1],
                [2, 1, 1, 2, 1, 2],
            ],
            hConstraints: [
                [0, 0, 0, 1, 0],
                [0, 0, 0, 0, 0],
                [2, 0, 0, 0, 0],
                [0, 0, 0, 0, 0],
                [0, 1, 0, 0, 0],
                [0, 0, 0, 1, 0],
            ],
            vConstraints: [
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
                [0, 0, 2, 0, 0, 0],
                [0, 0, 0, 0, 0, 0],
            ],
        });
    }

    private createUI() {
        const visSize = view.getVisibleSize();

        // Background graphics
        const bgNode = new Node('Background');
        bgNode.parent = this.node;
        bgNode.setPosition(0, 0, 0);
        const bgUT = bgNode.addComponent(UITransform);
        bgUT.setContentSize(visSize.width, visSize.height);
        const bgGfx = bgNode.addComponent(Graphics);
        bgGfx.fillColor = new Color(240, 245, 250, 255);
        bgGfx.rect(-visSize.width / 2, -visSize.height / 2, visSize.width, visSize.height);
        bgGfx.fill();

        // Title label
        const titleNode = new Node('Title');
        titleNode.parent = this.node;
        titleNode.setPosition(0, visSize.height / 2 - 50, 0);
        const titleUT = titleNode.addComponent(UITransform);
        titleUT.setContentSize(400, 50);
        this.titleLabel = titleNode.addComponent(Label);
        this.titleLabel.string = '';
        this.titleLabel.fontSize = 32;
        this.titleLabel.color = new Color(50, 50, 80, 255);
        this.titleLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        this.titleLabel.overflow = Label.Overflow.NONE;
        this.titleLabel.enableBold = true;

        // Hearts container
        const heartsNode = new Node('Hearts');
        heartsNode.parent = this.node;
        heartsNode.setPosition(0, visSize.height / 2 - 95, 0);
        heartsNode.addComponent(UITransform).setContentSize(200, 40);

        for (let i = 0; i < 3; i++) {
            const heartNode = new Node('Heart' + i);
            heartNode.parent = heartsNode;
            heartNode.setPosition((i - 1) * 45, 0, 0);
            heartNode.addComponent(UITransform).setContentSize(40, 40);
            const heartLabel = heartNode.addComponent(Label);
            heartLabel.fontSize = 32;
            heartLabel.string = '\u2764\uFE0F';
            heartLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
            this.heartLabels.push(heartLabel);
        }

        // Grid graphics node
        const gridNode = new Node('Grid');
        gridNode.parent = this.node;
        gridNode.setPosition(0, 0, 0);
        const gridUT = gridNode.addComponent(UITransform);
        gridUT.setContentSize(visSize.width, visSize.height);
        this.gridGraphics = gridNode.addComponent(Graphics);

        // UI overlay graphics (for buttons)
        const uiNode = new Node('UI');
        uiNode.parent = this.node;
        uiNode.setPosition(0, 0, 0);
        const uiUT = uiNode.addComponent(UITransform);
        uiUT.setContentSize(visSize.width, visSize.height);
        this.uiGraphics = uiNode.addComponent(Graphics);

        // Message label (for win/lose)
        const msgNode = new Node('Message');
        msgNode.parent = this.node;
        msgNode.setPosition(0, 0, 0);
        msgNode.addComponent(UITransform).setContentSize(400, 60);
        this.messageLabel = msgNode.addComponent(Label);
        this.messageLabel.string = '';
        this.messageLabel.fontSize = 36;
        this.messageLabel.color = new Color(50, 50, 50, 255);
        this.messageLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        this.messageLabel.overflow = Label.Overflow.NONE;
        this.messageLabel.enableBold = true;

        // Hint button
        this.drawHintButton();

        // Next level button (initially hidden)
        this.drawNextButton(false);
    }

    private drawHintButton() {
        const visSize = view.getVisibleSize();
        const btnY = -visSize.height / 2 + 70;
        const btnW = 200;
        const btnH = 50;

        this.uiGraphics.fillColor = new Color(100, 180, 100, 255);
        this.uiGraphics.roundRect(-btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
        this.uiGraphics.fill();
        this.uiGraphics.strokeColor = new Color(80, 150, 80, 255);
        this.uiGraphics.lineWidth = 2;
        this.uiGraphics.roundRect(-btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
        this.uiGraphics.stroke();

        const hintLabelNode = new Node('HintLabel');
        hintLabelNode.parent = this.node;
        hintLabelNode.setPosition(0, btnY, 0);
        hintLabelNode.addComponent(UITransform).setContentSize(btnW, btnH);
        const hintLabel = hintLabelNode.addComponent(Label);
        hintLabel.string = '\uD83D\uDCA1 Hint';
        hintLabel.fontSize = 24;
        hintLabel.color = new Color(255, 255, 255, 255);
        hintLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        hintLabel.enableBold = true;
    }

    private drawNextButton(show: boolean) {
        if (!show) return;
        const visSize = view.getVisibleSize();
        const btnY = -visSize.height / 2 + 140;
        const btnW = 220;
        const btnH = 50;

        this.uiGraphics.fillColor = new Color(70, 130, 220, 255);
        this.uiGraphics.roundRect(-btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
        this.uiGraphics.fill();

        const nextNode = new Node('NextLabel');
        nextNode.parent = this.node;
        nextNode.setPosition(0, btnY, 0);
        nextNode.addComponent(UITransform).setContentSize(btnW, btnH);
        const nextLabel = nextNode.addComponent(Label);
        nextLabel.string = 'Next Level \u27A1';
        nextLabel.fontSize = 24;
        nextLabel.color = new Color(255, 255, 255, 255);
        nextLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        nextLabel.enableBold = true;
    }

    private loadLevel(idx: number) {
        if (idx >= this.levels.length) {
            this.messageLabel.string = '\uD83C\uDF89 All levels complete!';
            this.messageLabel.color = new Color(50, 150, 50, 255);
            return;
        }
        this.currentLevel = idx;
        this.lives = 3;
        this.levelComplete = false;
        this.gameOver = false;
        this.messageLabel.string = '';

        const level = this.levels[idx];
        this.gridSize = level.size;

        // Deep copy grid
        this.grid = level.grid.map(row => [...row]);
        this.locked = level.grid.map(row => row.map(v => v !== EMPTY));

        this.titleLabel.string = `\uD83D\uDC31\uD83D\uDC36 Level ${idx + 1}`;
        this.updateHearts();
        this.clearCellLabels();
        this.drawGrid();
    }

    private clearCellLabels() {
        // Remove old label nodes
        for (const row of this.cellLabels) {
            for (const lbl of row) {
                if (lbl && lbl.node) lbl.node.destroy();
            }
        }
        this.cellLabels = [];
        for (const row of this.hConLabels) {
            for (const lbl of row) {
                if (lbl && lbl.node) lbl.node.destroy();
            }
        }
        this.hConLabels = [];
        for (const row of this.vConLabels) {
            for (const lbl of row) {
                if (lbl && lbl.node) lbl.node.destroy();
            }
        }
        this.vConLabels = [];

        // Also remove next label if exists
        const nextLbl = this.node.getChildByName('NextLabel');
        if (nextLbl) nextLbl.destroy();
    }

    private drawGrid() {
        this.gridGraphics.clear();
        const level = this.levels[this.currentLevel];
        const totalGridSize = this.gridSize * this.cellSize;
        const visSize = view.getVisibleSize();

        this.gridStartX = -totalGridSize / 2;
        this.gridStartY = totalGridSize / 2 - 30; // offset slightly up

        // Draw grid background
        this.gridGraphics.fillColor = new Color(255, 255, 255, 255);
        this.gridGraphics.roundRect(this.gridStartX - 8, this.gridStartY - totalGridSize - 8, totalGridSize + 16, totalGridSize + 16, 12);
        this.gridGraphics.fill();
        this.gridGraphics.strokeColor = new Color(200, 210, 220, 255);
        this.gridGraphics.lineWidth = 2;
        this.gridGraphics.roundRect(this.gridStartX - 8, this.gridStartY - totalGridSize - 8, totalGridSize + 16, totalGridSize + 16, 12);
        this.gridGraphics.stroke();

        // Draw cells
        for (let r = 0; r < this.gridSize; r++) {
            const labelRow: Label[] = [];
            for (let c = 0; c < this.gridSize; c++) {
                const x = this.gridStartX + c * this.cellSize;
                const y = this.gridStartY - r * this.cellSize - this.cellSize;
                const val = this.grid[r][c];
                const isLocked = this.locked[r][c];

                // Cell background
                if (isLocked) {
                    this.gridGraphics.fillColor = new Color(220, 230, 245, 255);
                } else if (val === EMPTY) {
                    this.gridGraphics.fillColor = new Color(245, 248, 252, 255);
                } else {
                    this.gridGraphics.fillColor = new Color(235, 242, 255, 255);
                }
                this.gridGraphics.roundRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6, 8);
                this.gridGraphics.fill();

                // Cell border
                this.gridGraphics.strokeColor = new Color(195, 205, 220, 255);
                this.gridGraphics.lineWidth = 1.5;
                this.gridGraphics.roundRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6, 8);
                this.gridGraphics.stroke();

                // Cell content label
                const cellNode = new Node(`Cell_${r}_${c}`);
                cellNode.parent = this.node;
                cellNode.setPosition(x + this.cellSize / 2, y + this.cellSize / 2, 0);
                cellNode.addComponent(UITransform).setContentSize(this.cellSize, this.cellSize);
                const cellLabel = cellNode.addComponent(Label);
                cellLabel.fontSize = 40;
                cellLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
                cellLabel.verticalAlign = Label.VerticalAlign.CENTER;
                cellLabel.string = this.getCellString(val);
                cellLabel.color = new Color(50, 50, 50, 255);
                labelRow.push(cellLabel);
            }
            this.cellLabels.push(labelRow);
        }

        // Draw horizontal constraints
        for (let r = 0; r < this.gridSize; r++) {
            const conRow: Label[] = [];
            for (let c = 0; c < this.gridSize - 1; c++) {
                const con = level.hConstraints[r][c];
                const x = this.gridStartX + (c + 1) * this.cellSize;
                const y = this.gridStartY - r * this.cellSize - this.cellSize / 2;

                const conNode = new Node(`HCon_${r}_${c}`);
                conNode.parent = this.node;
                conNode.setPosition(x, y, 0);
                conNode.addComponent(UITransform).setContentSize(20, 20);
                const conLabel = conNode.addComponent(Label);
                conLabel.fontSize = 16;
                conLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
                conLabel.enableBold = true;

                if (con === CON_DIFF) {
                    conLabel.string = '\u00D7';
                    conLabel.color = new Color(180, 80, 80, 255);
                    // Draw small circle background
                    this.gridGraphics.fillColor = new Color(255, 230, 230, 200);
                    this.gridGraphics.circle(x, y, 10);
                    this.gridGraphics.fill();
                } else if (con === CON_SAME) {
                    conLabel.string = '=';
                    conLabel.color = new Color(80, 80, 180, 255);
                    this.gridGraphics.fillColor = new Color(230, 230, 255, 200);
                    this.gridGraphics.circle(x, y, 10);
                    this.gridGraphics.fill();
                } else {
                    conLabel.string = '';
                }
                conRow.push(conLabel);
            }
            this.hConLabels.push(conRow);
        }

        // Draw vertical constraints
        for (let r = 0; r < this.gridSize - 1; r++) {
            const conRow: Label[] = [];
            for (let c = 0; c < this.gridSize; c++) {
                const con = level.vConstraints[r][c];
                const x = this.gridStartX + c * this.cellSize + this.cellSize / 2;
                const y = this.gridStartY - (r + 1) * this.cellSize;

                const conNode = new Node(`VCon_${r}_${c}`);
                conNode.parent = this.node;
                conNode.setPosition(x, y, 0);
                conNode.addComponent(UITransform).setContentSize(20, 20);
                const conLabel = conNode.addComponent(Label);
                conLabel.fontSize = 16;
                conLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
                conLabel.enableBold = true;

                if (con === CON_DIFF) {
                    conLabel.string = '\u00D7';
                    conLabel.color = new Color(180, 80, 80, 255);
                    this.gridGraphics.fillColor = new Color(255, 230, 230, 200);
                    this.gridGraphics.circle(x, y, 10);
                    this.gridGraphics.fill();
                } else if (con === CON_SAME) {
                    conLabel.string = '=';
                    conLabel.color = new Color(80, 80, 180, 255);
                    this.gridGraphics.fillColor = new Color(230, 230, 255, 200);
                    this.gridGraphics.circle(x, y, 10);
                    this.gridGraphics.fill();
                } else {
                    conLabel.string = '';
                }
                conRow.push(conLabel);
            }
            this.vConLabels.push(conRow);
        }
    }

    private getCellString(val: number): string {
        if (val === CAT) return '\uD83D\uDC31';
        if (val === DOG) return '\uD83D\uDC36';
        return '';
    }

    private updateHearts() {
        for (let i = 0; i < 3; i++) {
            if (i < this.lives) {
                this.heartLabels[i].string = '\u2764\uFE0F';
            } else {
                this.heartLabels[i].string = '\uD83E\uDD0D';
            }
        }
    }

    private onTouch(event: any) {
        if (this.levelComplete || this.gameOver) {
            // Check if clicking next level button
            const loc = event.getUILocation();
            const visSize = view.getVisibleSize();
            const localX = loc.x - visSize.width / 2;
            const localY = loc.y - visSize.height / 2;

            if (this.levelComplete) {
                const btnY = -visSize.height / 2 + 140;
                if (localX >= -110 && localX <= 110 && localY >= btnY - 25 && localY <= btnY + 25) {
                    this.loadLevel(this.currentLevel + 1);
                    return;
                }
            }
            if (this.gameOver) {
                // Tap to retry
                const btnY = -visSize.height / 2 + 140;
                if (localX >= -110 && localX <= 110 && localY >= btnY - 25 && localY <= btnY + 25) {
                    this.loadLevel(this.currentLevel);
                    return;
                }
            }
            return;
        }

        const loc = event.getUILocation();
        const visSize = view.getVisibleSize();
        const localX = loc.x - visSize.width / 2;
        const localY = loc.y - visSize.height / 2;

        // Check hint button
        const hintBtnY = -visSize.height / 2 + 70;
        if (localX >= -100 && localX <= 100 && localY >= hintBtnY - 25 && localY <= hintBtnY + 25) {
            this.giveHint();
            return;
        }

        // Check grid cell click
        const totalGridSize = this.gridSize * this.cellSize;
        const col = Math.floor((localX - this.gridStartX) / this.cellSize);
        const row = Math.floor((this.gridStartY - localY) / this.cellSize);

        if (row >= 0 && row < this.gridSize && col >= 0 && col < this.gridSize) {
            if (this.locked[row][col]) return;

            // Cycle: empty -> cat -> dog -> empty
            const oldVal = this.grid[row][col];
            let newVal = EMPTY;
            if (oldVal === EMPTY) newVal = CAT;
            else if (oldVal === CAT) newVal = DOG;
            else newVal = EMPTY;

            if (newVal !== EMPTY) {
                // Check against solution
                const level = this.levels[this.currentLevel];
                if (newVal !== level.solution[row][col]) {
                    // Wrong placement
                    this.lives--;
                    this.updateHearts();
                    this.flashCell(row, col, false);
                    if (this.lives <= 0) {
                        this.gameOver = true;
                        this.messageLabel.string = '\uD83D\uDE22 Game Over!';
                        this.messageLabel.color = new Color(200, 50, 50, 255);
                        this.drawRetryButton();
                    }
                    return;
                }
            }

            this.grid[row][col] = newVal;
            this.cellLabels[row][col].string = this.getCellString(newVal);

            // Redraw cell background
            this.redrawCell(row, col);

            // Check win
            if (this.checkWin()) {
                this.levelComplete = true;
                this.messageLabel.string = '\uD83C\uDF89 Level Complete!';
                this.messageLabel.color = new Color(50, 150, 50, 255);
                this.drawNextButton(true);
            }
        }
    }

    private flashCell(row: number, col: number, correct: boolean) {
        const x = this.gridStartX + col * this.cellSize;
        const y = this.gridStartY - row * this.cellSize - this.cellSize;

        if (correct) {
            this.gridGraphics.fillColor = new Color(180, 230, 180, 255);
        } else {
            this.gridGraphics.fillColor = new Color(255, 180, 180, 255);
        }
        this.gridGraphics.roundRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6, 8);
        this.gridGraphics.fill();

        // Reset after delay
        this.scheduleOnce(() => {
            this.redrawCell(row, col);
        }, 0.5);
    }

    private redrawCell(row: number, col: number) {
        const x = this.gridStartX + col * this.cellSize;
        const y = this.gridStartY - row * this.cellSize - this.cellSize;
        const val = this.grid[row][col];
        const isLocked = this.locked[row][col];

        if (isLocked) {
            this.gridGraphics.fillColor = new Color(220, 230, 245, 255);
        } else if (val === EMPTY) {
            this.gridGraphics.fillColor = new Color(245, 248, 252, 255);
        } else {
            this.gridGraphics.fillColor = new Color(235, 242, 255, 255);
        }
        this.gridGraphics.roundRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6, 8);
        this.gridGraphics.fill();
        this.gridGraphics.strokeColor = new Color(195, 205, 220, 255);
        this.gridGraphics.lineWidth = 1.5;
        this.gridGraphics.roundRect(x + 3, y + 3, this.cellSize - 6, this.cellSize - 6, 8);
        this.gridGraphics.stroke();
    }

    private checkWin(): boolean {
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                if (this.grid[r][c] === EMPTY) return false;
            }
        }
        return true;
    }

    private giveHint() {
        const level = this.levels[this.currentLevel];
        // Find first empty cell and fill it
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                if (this.grid[r][c] === EMPTY) {
                    this.grid[r][c] = level.solution[r][c];
                    this.locked[r][c] = true;
                    this.cellLabels[r][c].string = this.getCellString(this.grid[r][c]);
                    this.redrawCell(r, c);
                    this.flashCell(r, c, true);

                    if (this.checkWin()) {
                        this.levelComplete = true;
                        this.messageLabel.string = '\uD83C\uDF89 Level Complete!';
                        this.messageLabel.color = new Color(50, 150, 50, 255);
                        this.drawNextButton(true);
                    }
                    return;
                }
            }
        }
    }

    private drawRetryButton() {
        const visSize = view.getVisibleSize();
        const btnY = -visSize.height / 2 + 140;
        const btnW = 220;
        const btnH = 50;

        this.uiGraphics.fillColor = new Color(220, 80, 80, 255);
        this.uiGraphics.roundRect(-btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
        this.uiGraphics.fill();

        const retryNode = new Node('NextLabel');
        retryNode.parent = this.node;
        retryNode.setPosition(0, btnY, 0);
        retryNode.addComponent(UITransform).setContentSize(btnW, btnH);
        const retryLabel = retryNode.addComponent(Label);
        retryLabel.string = '\uD83D\uDD04 Retry';
        retryLabel.fontSize = 24;
        retryLabel.color = new Color(255, 255, 255, 255);
        retryLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
        retryLabel.enableBold = true;
    }
}
