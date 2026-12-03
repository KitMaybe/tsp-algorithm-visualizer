/**
 * Edge class representing an edge between two nodes
 */
class Edge {
  constructor(from, to, length) {
    this.from = from;
    this.to = to;
    this.length = length;
  }

  /**
   * Copy constructor
   */
  static copy(other) {
    return new Edge(other.from, other.to, other.length);
  }

  /**
   * Set edge values
   */
  set(from, to, length) {
    this.from = from;
    this.to = to;
    this.length = length;
  }

  /**
   * Check if this edge contains the given node
   */
  hasNode(nodeId) {
    return this.from === nodeId || this.to === nodeId;
  }

  /**
   * Swap from and to nodes
   */
  swap() {
    const tmp = this.from;
    this.from = this.to;
    this.to = tmp;
  }

  /**
   * Compare lengths with another edge
   * @return -1 if this.length < other.length, 1 if greater, 0 if equal
   */
  compare(other) {
    if (this.length < other.length) return -1;
    if (this.length > other.length) return 1;
    return 0;
  }

  /**
   * Clone this edge
   */
  clone() {
    return new Edge(this.from, this.to, this.length);
  }
}

