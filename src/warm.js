// Pre-compiles every shader program and renders one frame before the first visible frame,
// so the tour doesn't hitch while the GPU compiles the post-processing + shadow pipelines.
export async function warmComposer(renderer, composer, scene, camera) {
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
  } catch (err) {
    console.warn('Shader pre-compile skipped:', err);
  }
  composer.render();
  await new Promise((resolve) => requestAnimationFrame(resolve));
}
