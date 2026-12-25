export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // the browser needs the URL a little longer than the click itself
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
