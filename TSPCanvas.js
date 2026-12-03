/**
 * TSPCanvas class for rendering TSP nodes and connections
 */
class TSPCanvas {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext('2d');
    this.nNodes = 0;
    this.x = [];
    this.y = [];
    this.c = [];
    this.link = [];
    this.specialLink = [];
    this.tspInstance = null;

    this.size = 10;
    this.width = 0;
    this.height = 0;
    this.marginWidth = 0;
    this.marginHeight = 0;

    // Set up resize observer
    this.resizeObserver = new ResizeObserver(() => {
      this.calcSizes();
      this.repaint();
    });
    this.resizeObserver.observe(this.canvas);
  }

  /**
   * Calculate canvas sizes based on actual dimensions
   */
  calcSizes() {
    const canvasWidth = this.canvas.clientWidth;
    const canvasHeight = this.canvas.clientHeight;
    const dpi = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(canvasWidth * dpi);
    this.canvas.height = Math.round(canvasHeight * dpi);

    const min = Math.min(canvasWidth, canvasHeight);

    this.size = Math.floor(min / 32);
    if (this.size % 2 === 1) this.size++;

    this.marginWidth = 2 * this.size;
    this.marginHeight = 2 * this.size;
    this.width = canvasWidth - 2 * this.marginWidth;
    this.height = canvasHeight - 2 * this.marginHeight;

    this.ctx.setTransform(
      canvasWidth ? this.canvas.width / canvasWidth : 1, 0,
      0, canvasHeight ? this.canvas.height / canvasHeight : 1, 0, 0
    );

    if (this.tspInstance) {
      for (let i = 0; i < this.nNodes; i++) {
        this.x[i] = Math.floor(this.tspInstance.x[i] * this.width) + this.marginWidth;
        this.y[i] = Math.floor(this.tspInstance.y[i] * this.height) + this.marginHeight;
      }
    }
  }

  /**
   * Get minimum distance based on canvas size
   */
  getMinimumDistance() {
    this.calcSizes();
    return (2.0 * this.size) / this.width;
  }

  /**
   * Update canvas (called when size changes)
   */
  update() {
    this.repaint();
  }

  /**
   * Paint the canvas
   */
  repaint() {
    if (!this.canvas) return;

    // Fill background
    this.ctx.fillStyle = getComputedStyle(this.canvas).backgroundColor || 'white';
    this.ctx.fillRect(0, 0, this.width + 2 * this.marginWidth,
      this.height + 2 * this.marginHeight);

    // Draw all links
    for (let i = 1; i < this.nNodes; i++) {
      for (let j = 0; j < i; j++) {
        if (this.specialLink[i][j]) {
          this.drawSpecialLink(i, j);
        }
        if (this.link[i][j]) {
          this.drawLink(i, j);
        }
      }
    }

    // Mark all nodes
    for (let i = 0; i < this.nNodes; i++) {
      this.markNode(i);
    }
  }

  /**
   * Show nodes from TSPInstance
   */
  showNodes(tspInstance, nodeColor) {
    if (this.nNodes !== tspInstance.n) {
      this.nNodes = tspInstance.n;
      this.x = new Array(this.nNodes);
      this.y = new Array(this.nNodes);
      this.c = new Array(this.nNodes);
      this.link = Array(this.nNodes).fill(null).map(() => new Array(this.nNodes).fill(null));
      this.specialLink = Array(this.nNodes).fill(null).map(() => new Array(this.nNodes).fill(null));
    }

    this.tspInstance = tspInstance;
    this.calcSizes();

    for (let i = 0; i < this.nNodes; i++) {
      this.c[i] = nodeColor;

      for (let j = 0; j < this.nNodes; j++) {
        this.link[i][j] = null;
        this.specialLink[i][j] = null;
      }
    }

    this.repaint();
  }

  /**
   * Mark a single node
   */
  markNode(i, color = null) {
    if (i >= this.nNodes) return;

    if (color) this.c[i] = color;
    const fillColor = this.c[i] || '#00ff00';
    this.ctx.fillStyle = fillColor;
    this.ctx.fillRect(
      this.x[i] - this.size / 2,
      this.y[i] - this.size / 2,
      this.size,
      this.size
    );

    // Draw border
    this.ctx.strokeStyle = '#000';
    this.ctx.strokeRect(
      this.x[i] - this.size / 2,
      this.y[i] - this.size / 2,
      this.size,
      this.size
    );
  }

  /**
   * Mark all nodes with a color
   */
  markAllNodes(color = null) {
    for (let i = 0; i < this.nNodes; i++) {
      if (color) this.c[i] = color;
    }
    this.repaint();
  }

  /**
   * Draw a link between two nodes
   */
  drawLink(i, j, color = null) {
    if (i >= this.nNodes || j >= this.nNodes) return;

    if (color) {
      this.link[i][j] = color;
      this.link[j][i] = color;
    }

    const lineColor = this.link[i][j] || '#000';
    this.ctx.strokeStyle = lineColor;
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(this.x[i], this.y[i]);
    this.ctx.lineTo(this.x[j], this.y[j]);
    this.ctx.stroke();

    this.markNode(i);
    this.markNode(j);
  }

  /**
   * Draw all links
   */
  drawAllLinks() {
    for (let i = 0; i < this.nNodes - 1; i++) {
      for (let j = i + 1; j < this.nNodes; j++) {
        if (this.link[i][j]) {
          this.drawLink(i, j);
        }
      }
    }
  }

  /**
   * Draw special link (double line)
   */
  drawSpecialLink(i, j, color = null) {
    if (i >= this.nNodes || j >= this.nNodes) return;

    if (color) {
      this.specialLink[i][j] = color;
      this.specialLink[j][i] = color;
    }

    const lineColor = this.specialLink[i][j] || '#000';
    this.ctx.strokeStyle = lineColor;
    this.ctx.lineWidth = 1;

    for (let d = -2; d <= 2; d++) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.x[i] + d, this.y[i]);
      this.ctx.lineTo(this.x[j] + d, this.y[j]);
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(this.x[i], this.y[i] + d);
      this.ctx.lineTo(this.x[j], this.y[j] + d);
      this.ctx.stroke();
    }

    this.markNode(i);
    this.markNode(j);
  }

  /**
   * Erase a link
   */
  eraseLink(i, j, redraw = true) {
    if (i >= this.nNodes || j >= this.nNodes) return;

    this.link[i][j] = null;
    this.link[j][i] = null;

    if (redraw) {
      this.repaint();
    }
  }

  /**
   * Erase a special link
   */
  eraseSpecialLink(i, j, redraw = true) {
    if (i >= this.nNodes || j >= this.nNodes) return;

    this.specialLink[i][j] = null;
    this.specialLink[j][i] = null;

    if (redraw) {
      this.repaint();
    }
  }

  /**
   * Erase all links
   */
  eraseAllLinks() {
    for (let i = 0; i < this.nNodes; i++) {
      for (let j = 0; j < this.nNodes; j++) {
        this.link[i][j] = null;
      }
    }
    this.repaint();
  }

  /**
   * Erase all special links
   */
  eraseAllSpecialLinks() {
    for (let i = 0; i < this.nNodes; i++) {
      for (let j = 0; j < this.nNodes; j++) {
        this.specialLink[i][j] = null;
      }
    }
    this.repaint();
  }

  /**
   * Draw parallel link
   */
  drawParallelLink(i, j, color) {
    if (i >= this.nNodes || j >= this.nNodes) return;

    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;

    if ((this.x[i] - this.x[j]) * (this.x[i] - this.x[j]) <
      (this.y[i] - this.y[j]) * (this.y[i] - this.y[j])) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.x[i] - 3, this.y[i]);
      this.ctx.lineTo(this.x[j] - 3, this.y[j]);
      this.ctx.stroke();
    } else {
      this.ctx.beginPath();
      this.ctx.moveTo(this.x[i], this.y[i] - 3);
      this.ctx.lineTo(this.x[j], this.y[j] - 3);
      this.ctx.stroke();
    }
  }

  /**
   * Destroy canvas
   */
  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }
}

