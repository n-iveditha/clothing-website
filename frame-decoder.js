self.addEventListener("message", async event => {
  const { index, url, width, height, generation } = event.data;
  let bitmap;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const resizeOptions = width >= height * 16 / 9
      ? { resizeWidth: width }
      : { resizeHeight: height };
    bitmap = await createImageBitmap(await response.blob(), {
      ...resizeOptions,
      resizeQuality: "low"
    });
    self.postMessage({ index, generation, bitmap }, [bitmap]);
    bitmap = null;
  } catch (error) {
    if (bitmap) bitmap.close();
    self.postMessage({
      index,
      generation,
      error: error instanceof Error ? error.message : String(error)
    });
  }
});
