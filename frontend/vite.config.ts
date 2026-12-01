import { sveltekit } from "@sveltejs/kit/vite";
import { mdsvex } from "mdsvex";
import Icons from "unplugin-icons/vite";
import { defineConfig } from "vite";
import kitConfig from "./kit.config.js";

export default defineConfig({
	plugins: [
		// mdsvex 1.x is a Vite plugin (0.x was a Svelte preprocessor); it must
		// come before sveltekit().
		mdsvex({ extensions: [".md"] }),
		sveltekit(kitConfig()),
		Icons({
			autoInstall: true,
			compiler: "svelte",
		}),
	],
});
