/* Virtual repositories of the GitHub app. Nothing leaves the browser. */
export interface Commit {
  readonly id: string
  readonly title: string
  readonly body: string
  readonly author: string
  readonly at: number
  readonly files: Readonly<Record<string, string>>
  readonly pushed: boolean
}

export interface Branch {
  readonly name: string
  readonly commits: readonly Commit[]
  readonly published: boolean
}

export interface Repository {
  readonly id: string
  readonly branch: string
  readonly branches: readonly Branch[]
  /* Files as they are on the disk, with what has not been committed. */
  readonly files: Readonly<Record<string, string>>
}

export type DiffLine = Readonly<{ kind: 'same' | 'added' | 'removed'; text: string; before: number | null; after: number | null }>

export const headOf = (repository: Repository): Branch =>
  repository.branches.find(item => item.name === repository.branch) ?? repository.branches[0]

export const committed = (repository: Repository): Readonly<Record<string, string>> => headOf(repository).commits[0].files

export type FileChange = 'added' | 'modified' | 'removed'

export function changesOf(before: Readonly<Record<string, string>>, after: Readonly<Record<string, string>>): readonly { path: string; kind: FileChange }[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()
    .filter(path => before[path] !== after[path])
    .map(path => ({ path, kind: !(path in before) ? 'added' : !(path in after) ? 'removed' : 'modified' }))
}

/* Longest common subsequence: enough for the short files of these repositories. */
export function diff(before: string, after: string): readonly DiffLine[] {
  const a = before === '' ? [] : before.split('\n')
  const b = after === '' ? [] : after.split('\n')
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])

  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) lines.push({ kind: 'same', text: a[i], before: ++i, after: ++j })
    else if (i < a.length && (j === b.length || table[i + 1][j] >= table[i][j + 1])) lines.push({ kind: 'removed', text: a[i], before: ++i, after: null })
    else lines.push({ kind: 'added', text: b[j], before: null, after: ++j })
  }
  return lines
}

export function commitId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(4)), value => value.toString(16).padStart(2, '0')).join('').slice(0, 7)
}

/* The light of the board follows this file once it is pushed. */
export const BLINK_FILE = 'Blinky/MainPage.xaml.cs'

const blinky = (interval: number, comment = '') => `using System;
using Windows.Devices.Gpio;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;

namespace Blinky
{
    public sealed partial class MainPage : Page
    {
        private const int LED_PIN = 5;
        private const int INTERVAL = ${interval};${comment}
        private readonly DispatcherTimer timer = new DispatcherTimer();
        private GpioPin pin;
        private GpioPinValue value = GpioPinValue.High;

        public MainPage()
        {
            InitializeComponent();
            pin = GpioController.GetDefault()?.OpenPin(LED_PIN);
            pin?.SetDriveMode(GpioPinDriveMode.Output);
            timer.Interval = TimeSpan.FromMilliseconds(INTERVAL);
            timer.Tick += (sender, e) => Toggle();
            timer.Start();
        }

        private void Toggle()
        {
            value = value == GpioPinValue.High ? GpioPinValue.Low : GpioPinValue.High;
            pin?.Write(value);
        }
    }
}`

export function blinkInterval(files: Readonly<Record<string, string>>): number | null {
  const match = files[BLINK_FILE]?.match(/^\s*private const int INTERVAL\s*=\s*(\d{1,6})\s*;/m)
  return match ? Math.max(60, Math.min(10_000, Number(match[1]))) : null
}

const HOUR = 3_600_000

export function createRepositories(): readonly Repository[] {
  const now = Date.now()
  const make = (id: string, steps: readonly (readonly [title: string, author: string, hours: number, files: Readonly<Record<string, string>>])[]): Repository => {
    const commits = steps.map(([title, author, hours, files], index) => ({
      id: ['4f1c2ab', '9e07d35', 'b83a610'][index], title, body: '', author, at: now - hours * HOUR, files, pushed: true,
    }))
    return { id, branch: 'main', branches: [{ name: 'main', commits, published: true }], files: commits[0].files }
  }

  const readme = '# Blinky\n\nThe "Hello, world!" of the boards: a light that blinks.\n\nChange INTERVAL in MainPage.xaml.cs, commit and push.\nThe device deploys it by itself.'
  const samples = '# Digits\n\nRecognizes one handwritten digit, from 0 to 9.\n\n- Input: 28 x 28 pixels, white on black\n- Output: ten probabilities'
  const model = 'input: [1, 1, 28, 28]\nlayers:\n  - conv: { filters: 10, kernel: 5, stride: 2 }\n  - relu\n  - conv: { filters: 20, kernel: 3, stride: 2 }\n  - relu\n  - dense: 10\n  - softmax'

  return [
    make('blinky', [
      ['Slow down the light', 'Aura Medina', 20, { 'README.md': readme, [BLINK_FILE]: blinky(1000) }],
      ['Add the instructions', 'Lin Park', 52, { 'README.md': readme, [BLINK_FILE]: blinky(500) }],
      ['First light', 'Aura Medina', 75, { [BLINK_FILE]: blinky(500) }],
    ]),
    make('digits-ml', [
      ['Use strides instead of pooling', 'Tomás Rey', 31, { 'README.md': samples, 'model.yaml': model }],
      ['Describe the model', 'Tomás Rey', 96, { 'README.md': samples, 'model.yaml': model.replaceAll(', stride: 2', '') }],
    ]),
    make('kiosk-welcome', [
      ['Greet whoever arrives', 'Lin Park', 8, { 'README.md': '# Welcome\n\nText of the screen at the entrance.', 'messages.json': '{\n  "title": "Hello!",\n  "body": "Touch the screen to begin.",\n  "seconds": 12\n}' }],
      ['Create the project', 'Lin Park', 9, { 'README.md': '# Welcome' }],
    ]),
  ]
}
