import { fitScale, zoomScale } from './model.js';
export class Preview {
  constructor(stage, surface, frame, image, onScale) {
    Object.assign(this, { stage, surface, frame, image, onScale, width: 1920, height:1080, zoom: null });
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(stage);
  }
  size(width, height) { this.width = width; this.height = height; this.layout(); }
  layout() {
    const space = 32;
    const fit = fitScale(Math.max(1,this.stage.clientWidth-space), Math.max(1,this.stage.clientHeight-space), this.width, this.height);
    const scale = this.zoom ?? fit;
    this.surface.style.width = Math.round(this.width*scale)+'px';
    this.surface.style.height = Math.round(this.height*scale)+'px';
    for (const node of [this.frame,this.image]) {
      node.style.width=this.width+'px'; node.style.height=this.height+'px';
      node.style.transform='scale('+scale+')';
    }
    this.stage.classList.toggle('overflowing', this.width*scale>this.stage.clientWidth-space || this.height*scale>this.stage.clientHeight-space);
    this.stage.style.setProperty('--preview-scale',String(scale));
    this.onScale(scale, this.zoom===null);
  }
  adjust(delta) {
    const current=this.zoom ?? fitScale(Math.max(1,this.stage.clientWidth-32),Math.max(1,this.stage.clientHeight-32),this.width,this.height);
    this.zoom=zoomScale(current*delta); this.layout();
  }
  fit() { this.zoom=null; this.layout(); }
  live(url) { this.image.hidden=true; this.frame.hidden=false; this.frame.src=url; }
  clear() { this.frame.src='about:blank'; this.frame.hidden=true; this.image.hidden=true; }
  snapshot(src) { this.frame.src='about:blank'; this.frame.hidden=true; this.image.src=src; this.image.hidden=false; }
}
