const MAX_DATA_URL_LENGTH = 400_000;

export default function compressImage(file) {
  if (!file?.type?.startsWith('image/')) {
    return Promise.reject(new Error('Choose an image file.'));
  }
  if (file.size > 15 * 1024 * 1024) {
    return Promise.reject(new Error('Choose an image smaller than 15 MB.'));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, 1200 / image.width, 900 / image.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('This browser could not process the selected image.'));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42]) {
        const webp = canvas.toDataURL('image/webp', quality);
        const result = webp.startsWith('data:image/webp;')
          ? webp
          : canvas.toDataURL('image/jpeg', quality);
        if (result.length <= MAX_DATA_URL_LENGTH) {
          resolve(result);
          return;
        }
      }
      reject(new Error('Image is still too large after compression. Choose a smaller image.'));
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('The selected image could not be opened.'));
    };
    image.src = objectUrl;
  });
}
