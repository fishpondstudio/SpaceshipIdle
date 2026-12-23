import { RingBuffer } from "@project/shared/src/utils/RingBuffer";
import { BitmapText, Container, type DestroyOptions, Mesh, MeshGeometry, Shader, UniformGroup } from "pixi.js";
import { Fonts } from "../assets";
import { GameOptionUpdated } from "../game/Events";
import { getVersion } from "../game/Version";
import { G } from "../utils/Global";
import vert from "./shader.vert?raw";
import frag from "./starfield.frag?raw";

export class Starfield extends Container {
   private quad: Mesh<MeshGeometry, Shader>;
   private fps: RingBuffer<number>;
   private watermark: BitmapText;
   private version: string;
   private uniforms = new UniformGroup({
      iTime: { value: Math.random() * 1_000_000, type: "f32" },
      iResolution: { value: new Float32Array(3), type: "vec3<f32>" },
      iStrength: { value: 1, type: "f32" },
   });

   constructor() {
      super();
      const geometry = new MeshGeometry({
         positions: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
         uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
         indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      });
      const shader = Shader.from({
         gl: { vertex: vert, fragment: frag },
         resources: { starfield: this.uniforms },
      });
      this.quad = this.addChild(new Mesh({ geometry, shader }));

      this.version = getVersion();
      this.watermark = G.scene.overlay.addChild(
         new BitmapText({
            text: "",
            style: { fontFamily: Fonts.SpaceshipIdle, fontSize: 12, align: "right" },
            tint: 0x999999,
         }),
      );
      this.watermark.anchor.set(1, 1);
      this.fps = new RingBuffer<number>(120);

      this.onResize();
      G.pixi.renderer.on("resize", this.onResize, this);
      GameOptionUpdated.on(this.updateNebulaStrength.bind(this));
   }

   public updateNebulaStrength(): void {
      this.uniforms.uniforms.iStrength = G.save.options.nebulaStrength;
   }

   onResize() {
      const app = G.pixi;
      // The shader works with physical pixels, unlike `app.screen`
      this.uniforms.uniforms.iResolution = new Float32Array([app.canvas.width, app.canvas.height, 1]);
      this.quad.setSize(app.screen.width, app.screen.height);
      this.watermark.position.set(app.screen.width - 10, app.screen.height - 10);
   }

   override destroy(options?: DestroyOptions): void {
      super.destroy(options);
   }

   public update(): void {
      this.fps.push(G.pixi.ticker.FPS);
      this.watermark.text = `TICK: ${G.save.data.tick}    FPS: ${Math.round(this.fps.reduce(sum, 0) / this.fps.size)}    VERSION: ${this.version}    ${navigator.onLine ? "ONLINE" : "OFFLINE"}`;
      this.uniforms.uniforms.iTime += G.pixi.ticker.elapsedMS / 1000;
   }
}

function sum(result: number, value: number): number {
   return result + value;
}
