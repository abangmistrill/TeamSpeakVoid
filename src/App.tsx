/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppShell } from './components/AppShell';
import { VoipProvider } from './hooks/useVoipStore';

export default function App() {
  return (
    <VoipProvider>
      <AppShell />
    </VoipProvider>
  );
}
