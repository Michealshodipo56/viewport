import { fitScale, zoomScale, DEFAULT_VIEWPORT } from './model.js';
export class Preview {
  constructor(stage, surface, frame, image, onScale) {
    Object.assign(this, { stage, surface, frame, image, onScale, ...DEFAULT_VIEWPORT, zoom: null, imageSize:null });
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(stage);
  }
  size(width, height) { this.width = width; this.height = height; this.imageSize=null; this.layout(); }
  fitValue(){const {width,height}=this.imageSize??this;const w=Math.max(1,this.stage.clientWidth-32);const h=Math.max(1,this.stage.clientHeight-32);return this.imageSize?.fullPage?Math.max(.01,Math.min(1,w/width)):fitScale(w,h,width,height);}
  layout() {
    const space = 32;
    const {width,height}=this.imageSize??this;
    const fit = this.fitValue();
    const scale = this.zoom ?? fit;
    this.surface.style.width = Math.round(width*scale)+'px';
    this.surface.style.height = Math.round(height*scale)+'px';
    for (const node of [this.frame,this.image]) {
      node.style.width=(node===this.image?width:this.width)+'px'; node.style.height=(node===this.image?height:this.height)+'px';
      node.style.transform='scale('+scale+')';
    }
    this.stage.classList.toggle('overflowing', width*scale>this.stage.clientWidth-space || height*scale>this.stage.clientHeight-space);
    this.stage.style.setProperty('--preview-scale',String(scale));
    this.onScale(scale, this.zoom===null);
  }
  adjust(delta) {
    const current=this.zoom ?? this.fitValue();
    this.zoom=zoomScale(current*delta); this.layout();
  }
  fit() { this.zoom=null; this.layout(); }
  live(url) { this.imageSize=null; this.layout(); this.image.hidden=true; this.frame.hidden=false; this.frame.src=url; }
  clear() { this.imageSize=null; this.layout(); this.frame.src='about:blank'; this.frame.hidden=true; this.image.hidden=true; }
  snapshot(src,width,height,fullPage=false) { this.imageSize={width,height,fullPage}; this.frame.src='about:blank'; this.frame.hidden=true; this.image.src=src; this.image.hidden=false; this.fit(); }
}
