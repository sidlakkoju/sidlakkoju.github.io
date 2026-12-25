// Keep the original links usable offline, on API failure and during staged rollout.
const repo = 'sidlakkoju/roadster-racing'
const formats = {
  macOS: ['.zip', 'Installer · macOS 14+'],
  'Windows-x86_64': ['.exe', 'Installer · x86-64'],
  'Linux-x86_64': ['.tar.gz', 'Installer · x86-64 · Zenity'],
}

export function applyAssets(dialog, assets) {
  for (const link of dialog.querySelectorAll('[data-platform]')) {
    const platform = link.dataset.platform
    const [suffix, label] = formats[platform]
    const file = 'Roadster-Setup-' + platform + suffix
    if (!assets.some(a => a.name === file && a.state === 'uploaded' && a.size > 0)) continue
    link.href = 'https://github.com/' + repo + '/releases/download/installers/' + file
    link.querySelector('small').textContent = label
    dialog.querySelector('.manual').hidden = false
  }
}

export async function offerInstallers(dialog) {
  const response = await fetch('https://api.github.com/repos/' + repo + '/releases/tags/installers', {
    credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) return
  const release = await response.json()
  if (!release.draft && !release.prerelease) applyAssets(dialog, release.assets)
}
