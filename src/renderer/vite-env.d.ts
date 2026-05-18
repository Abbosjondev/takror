/// <reference types="vite/client" />

import type { TakrorIpc } from '../shared/ipc'

declare global {
	interface Window {
		takror: TakrorIpc
	}
}

export {}
