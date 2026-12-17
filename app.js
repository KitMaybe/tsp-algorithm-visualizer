/**
 * Main controller for TSP Demo application
 */

class TSPDemoController {
  constructor() {
    this.algorithms = {};
    this.currentAlgorithm = null;
    this.canvas = document.getElementById('canvas');
    this.algorithmSelect = document.getElementById('algorithm');
    this.sizeInput = document.getElementById('size');
    this.newButton = document.getElementById('newButton');
    this.resetButton = document.getElementById('resetButton');
    this.stepButton = document.getElementById('stepButton');
    this.runButton = document.getElementById('runButton');
    this.fastRunButton = document.getElementById('fastRunButton');
    this.solveButton = document.getElementById('solveButton');
    this.compareButton = document.getElementById('compareButton');
    this.speedOptions = document.querySelectorAll('input[name="speed"]');
    this.statusLabel = document.getElementById('status');
    this.resultLabel = document.getElementById('result');
    this.optimumLabel = document.getElementById('optimum');
    this.calculationTimeLabel = document.getElementById('calculationTime');
    this.initialTourRadios = document.querySelectorAll('input[name="initialTour"]');
    this.lkDepthInput = document.getElementById('lkDepth');
    this.comparison = document.getElementById('comparison');
    this.comparisonStatus = document.getElementById('comparisonStatus');
    this.comparisonResults = document.getElementById('comparisonResults');

    this.currentSize = this.sizeInput.valueAsNumber;
    this.animationSpeed = Number(document.querySelector('input[name="speed"]:checked').value);

    this.initialize();
  }

  /**
   * Initialize the application
   */
  initialize() {
    // Create algorithm instances
    this.algorithms['3opt'] = new TSP3OptAlgorithm(this.canvas);
    const sharedCanvas = this.algorithms['3opt'].canvas;
    this.algorithms['2opt'] = new TSP2OptAlgorithm(sharedCanvas);
    this.algorithms['lk'] = new TSPLinKernighanAlgorithm(sharedCanvas);
    this.algorithms['heldkarp'] = new TSPHeldKarpAlgorithm(sharedCanvas);
    this.algorithms['branchbound'] = new TSPBranchBoundAlgorithm(sharedCanvas);
    this.algorithms['branchbound2optlk'] = new TSP2OptLKBranchBoundAlgorithm(sharedCanvas);
    this.algorithms['branchboundchristofideslk'] = new TSPChristofidesLKBranchBoundAlgorithm(sharedCanvas);
    this.algorithms['nearest'] = new TSPNearestNeighborAlgorithm(sharedCanvas);
    this.algorithms['insertion'] = new TSPInsertionAlgorithm(sharedCanvas);
    this.algorithms['christofides'] = new TSPChristofidesAlgorithm(sharedCanvas);
    this.algorithms['christofides2opt'] = new TSPChristofides2OptAlgorithm(sharedCanvas);
    this.algorithms['christofideslk'] = new TSPChristofidesLKAlgorithm(sharedCanvas);

    this.currentAlgorithm = this.algorithms['3opt'];
    this.applyOptions();

    // Setup event listeners
    this.setupEventListeners();

    // Setup UI
    this.updateStatus('「新規」または「ステップ」を押して開始してください。');
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    this.algorithmSelect.addEventListener('change', (e) => this.onAlgorithmChange(e));
    this.sizeInput.addEventListener('change', () => this.onSizeChange());
    this.newButton.addEventListener('click', () => this.onNewProblem());
    this.resetButton.addEventListener('click', () => this.onReset());
    this.stepButton.addEventListener('click', () => this.onStep());
    this.runButton.addEventListener('click', () => this.onRun());
    this.fastRunButton.addEventListener('click', () => this.onFastRun());
    this.solveButton.addEventListener('click', () => this.onSolve());
    this.compareButton.addEventListener('click', () => this.onCompare());

    this.speedOptions.forEach(radio => {
      radio.addEventListener('change', (e) => this.onSpeedChange(e));
    });

    this.initialTourRadios.forEach(radio => {
      radio.addEventListener('change', (e) => this.onInitialTourChange(e));
    });

    this.lkDepthInput.addEventListener('change', () => this.onLkDepthChange());
  }

  /**
   * Algorithm selection changed
   */
  onAlgorithmChange(e) {
    const algorithm = e.target.value;
    const problem = this.currentAlgorithm.tsp;
    this.currentAlgorithm = this.algorithms[algorithm] || this.algorithms['3opt'];
    document.getElementById('title').textContent = `TSP: ${e.target.selectedOptions[0].textContent}`;
    this.applyOptions();
    if (!problem) {
      this.onNewProblem();
      return;
    }

    this.currentAlgorithm.setProblem(problem);
    this.resultLabel.textContent = '';
    this.updateCalculationTime();
    this.updateStatus('同じ頂点配置で解法を切り替えました。');
  }

  applyOptions() {
    this.currentAlgorithm.setSpeed(this.animationSpeed);
    if (this.currentAlgorithm.setRandomStart) {
      const selected = document.querySelector('input[name="initialTour"]:checked');
      this.currentAlgorithm.setRandomStart(selected.value === 'random');
    }
    if (this.currentAlgorithm.setMaxDepth) {
      this.currentAlgorithm.setMaxDepth(this.getLkDepth());
    }
  }

  getLkDepth() {
    const min = Number(this.lkDepthInput.min);
    const max = Number(this.lkDepthInput.max);
    const depth = this.lkDepthInput.valueAsNumber;
    const valid = Number.isFinite(depth) ? Math.min(max, Math.max(min, Math.round(depth))) : 5;
    this.lkDepthInput.value = valid;
    return valid;
  }

  onLkDepthChange() {
    this.applyOptions();
    this.clearComparison();
    this.updateStatus(`LK法の深さを${this.getLkDepth()}に設定しました。`);
  }

  /**
   * Problem size changed
   */
  onSizeChange() {
    const size = this.getInputSize();
    if (size === null) return;

    this.currentSize = size;
    this.onNewProblem();
  }

  getInputSize() {
    const size = this.sizeInput.valueAsNumber;
    if (!Number.isSafeInteger(size) || size < 3) {
      this.updateStatus('頂点数は3以上の整数を入力してください。');
      return null;
    }

    return size;
  }

  /**
   * Create new problem
   */
  onNewProblem() {
    const size = this.getInputSize();
    if (size === null) return;

    this.currentSize = size;
    this.currentAlgorithm.newProblem(this.currentSize);
    this.clearComparison();
    this.updateStatus(`新規問題を生成しました。頂点数: ${this.currentSize}`);
    this.resultLabel.textContent = '';
    this.updateCalculationTime();
  }

  /**
   * Reset algorithm
   */
  onReset() {
    this.currentAlgorithm.reset();
    this.updateStatus('リセットしました。');
    this.resultLabel.textContent = '';
    this.updateCalculationTime();
  }

  /**
   * Execute one step
   */
  async onStep() {
    if (!this.currentAlgorithm.runnable) {
      this.updateStatus('まず「新規」を押してください。');
      return;
    }

    this.setBusy(true);
    try {
      const continueFlag = await this.currentAlgorithm.runStepWithTiming();
      this.updateStatus(this.currentAlgorithm.getStatus());

      if (!continueFlag) {
        this.currentAlgorithm.runnable = false;
        this.resultLabel.textContent = `${this.currentAlgorithm.getResultLabel()}: ${this.currentAlgorithm.getTourLength().toFixed(4)}`;
        this.updateStatus('最適化完了。「リセット」または「新規」で再開できます。');
      }
    } catch (error) {
      this.updateStatus(`実行エラー: ${error.message}`);
      console.error(error);
    } finally {
      this.updateCalculationTime();
      this.setBusy(false);
    }
  }

  /**
   * Run algorithm continuously
   */
  async onRun() {
    if (!this.currentAlgorithm.runnable) {
      this.updateStatus('まず「新規」を押してください。');
      return;
    }

    this.setBusy(true);
    this.updateStatus('実行中...');

    try {
      await this.currentAlgorithm.run(() => {
        this.updateStatus(this.currentAlgorithm.getStatus());
        this.updateCalculationTime();
      });
      this.resultLabel.textContent = `${this.currentAlgorithm.getResultLabel()}: ${this.currentAlgorithm.getTourLength().toFixed(4)}`;
      this.updateStatus('実行完了。');
    } catch (error) {
      this.updateStatus(`実行エラー: ${error.message}`);
      console.error(error);
    } finally {
      this.currentAlgorithm.running = false;
      this.updateCalculationTime();
      this.setBusy(false);
    }
  }

  async onFastRun() {
    if (!this.currentAlgorithm.runnable) {
      this.updateStatus('まず「新規」または「リセット」を押してください。');
      return;
    }

    this.setBusy(true);
    this.updateStatus('実行中...');
    try {
      await this.currentAlgorithm.runFast();
      this.resultLabel.textContent = `${this.currentAlgorithm.getResultLabel()}: ${this.currentAlgorithm.getTourLength().toFixed(4)}`;
      this.updateStatus('実行完了。');
    } catch (error) {
      this.updateStatus(`実行エラー: ${error.message}`);
      console.error(error);
    } finally {
      this.updateCalculationTime();
      this.setBusy(false);
    }
  }

  async onCompare() {
    if (!this.currentAlgorithm.tsp) {
      this.updateStatus('まず「新規」を押してください。');
      return;
    }

    this.setBusy(true);
    this.comparison.hidden = false;
    this.comparisonResults.replaceChildren();
    const results = [];
    const randomStart = document.querySelector('input[name="initialTour"]:checked').value === 'random';
    const lkDepth = this.getLkDepth();
    // 厳密解法は「Christofides法 + LK + 分枝限定法」のみを比較対象にする
    const excludedExactSolvers = new Set(['heldkarp', 'branchbound', 'branchbound2optlk']);
    const options = Array.from(this.algorithmSelect.options)
      .filter(option => !excludedExactSolvers.has(option.value));
    let benchmarkCanvas;

    try {
      benchmarkCanvas = new TSPCanvas(document.createElement('canvas'));
      for (const option of options) {
        this.comparisonStatus.textContent = `計算中: ${option.textContent}`;
        await new Promise(resolve => setTimeout(resolve, 0));
        const row = { key: option.value, name: option.textContent };
        try {
          const result = await runBenchmarkAlgorithm(
            this.algorithms[option.value].constructor,
            this.currentAlgorithm.tsp,
            benchmarkCanvas,
            randomStart,
            lkDepth
          );
          row.length = result.length;
          row.timeMs = result.timeMs;
        } catch (error) {
          row.error = error instanceof Error ? error.message || error.name : String(error) || '不明なエラー';
          console.error(error);
        }
        results.push(row);
        this.renderComparison(results);
      }

      const optimum = results.find(row => row.key === 'branchboundchristofideslk');
      if (!optimum || optimum.error) {
        this.comparisonStatus.textContent = '最適解を計算できなかったため、近似率は表示できません。';
      } else if (optimum.length === 0) {
        this.comparisonStatus.textContent = '最適巡回路長が0のため、近似率は定義できません。';
      } else {
        this.comparisonStatus.textContent = '比較が完了しました。';
      }
    } catch (error) {
      const message = error instanceof Error ? error.message || error.name : String(error) || '不明なエラー';
      this.comparisonStatus.textContent = `比較エラー: ${message}`;
      console.error(error);
    } finally {
      if (benchmarkCanvas) benchmarkCanvas.destroy();
      this.setBusy(false);
    }
  }

  renderComparison(results) {
    const optimum = results.find(row => row.key === 'branchboundchristofideslk' && !row.error);
    this.comparisonResults.replaceChildren();
    for (const result of results) {
      const row = document.createElement('tr');
      const ratio = optimum && optimum.length > 0 && !result.error
        ? (result.length / optimum.length).toFixed(4)
        : '—';
      const values = result.error
        ? [result.name, `エラー: ${result.error}`, '—', '—']
        : [result.name, result.length.toFixed(4), (result.timeMs / 1000).toFixed(3), ratio];
      for (const value of values) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      }
      this.comparisonResults.appendChild(row);
    }
  }

  clearComparison() {
    this.comparison.hidden = true;
    this.comparisonResults.replaceChildren();
    this.comparisonStatus.textContent = '';
  }

  /**
   * Solve optimally
   */
  async onSolve() {
    if (!this.currentAlgorithm.tsp) {
      this.updateStatus('まず「新規」を押してください。');
      return;
    }

    this.setBusy(true);
    this.updateStatus('最適解を計算中...');

    try {
      const length = await this.currentAlgorithm.solve();
      this.resultLabel.textContent = `最適ツアーの長さ: ${length.toFixed(4)}`;
      this.updateStatus('最適解を計算しました。');
    } catch (error) {
      this.updateStatus(`計算エラー: ${error.message}`);
      console.error(error);
    } finally {
      this.updateCalculationTime();
      this.setBusy(false);
    }
  }

  setBusy(busy) {
    document.querySelectorAll('.controls button, .controls select, .controls input')
      .forEach(control => { control.disabled = busy; });
  }

  /**
   * Speed changed
   */
  onSpeedChange(e) {
    this.animationSpeed = parseInt(e.target.value);
    this.currentAlgorithm.setSpeed(this.animationSpeed);
  }

  /**
   * Initial tour option changed
   */
  onInitialTourChange(e) {
    if (this.currentAlgorithm.setRandomStart) {
      this.currentAlgorithm.setRandomStart(e.target.value === 'random');
    }
    this.clearComparison();
  }

  /**
   * Update status message
   */
  updateStatus(message) {
    if (this.statusLabel) {
      this.statusLabel.textContent = message;
    }
  }

  updateCalculationTime() {
    const timeSeconds = (this.currentAlgorithm.calculationTimeMs / 1000).toFixed(3);
    this.calculationTimeLabel.textContent = `計算時間: ${timeSeconds} 秒`;
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new TSPDemoController();
});

