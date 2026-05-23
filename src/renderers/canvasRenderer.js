export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.penDown = false;
    this.penColor = "#17201d";
    this.position = { x: 0, y: 0 };
  }

  reset(initInstruction) {
    this.canvas.width = initInstruction.width;
    this.canvas.height = initInstruction.height;
    this.penDown = false;
    this.position = { x: 0, y: 0 };
    this.ctx.fillStyle = initInstruction.background;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
  }

  execute(instruction) {
    switch (instruction.op) {
      case "INIT":
        this.reset(instruction);
        break;
      case "PEN_COLOR":
        this.penColor = instruction.value;
        this.ctx.strokeStyle = instruction.value;
        break;
      case "PEN_WIDTH":
        this.ctx.lineWidth = instruction.value;
        break;
      case "PEN_UP":
        this.penDown = false;
        this.ctx.closePath();
        break;
      case "PEN_DOWN":
        this.penDown = true;
        this.ctx.beginPath();
        this.ctx.moveTo(this.position.x, this.position.y);
        break;
      case "MOVE_TO":
        this.position = { x: instruction.x, y: instruction.y };
        if (this.penDown) this.ctx.moveTo(instruction.x, instruction.y);
        break;
      case "LINE_TO":
        this.drawLine(instruction.x, instruction.y);
        break;
      case "TEXT_RENDER":
        this.drawText(instruction);
        break;
    }
  }

  drawLine(x, y) {
    if (this.penDown) {
      this.ctx.lineTo(x, y);
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(x, y);
    }

    this.position = { x, y };
  }

  drawText(instruction) {
    this.ctx.save();
    this.ctx.fillStyle = this.penColor;
    this.ctx.font = `${instruction.size}px Georgia, serif`;
    this.ctx.textAlign = instruction.align;
    this.ctx.textBaseline = "middle";
    this.ctx.fillText(instruction.text, instruction.x, instruction.y);
    this.ctx.restore();
  }
}
