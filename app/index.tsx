// Entry: animated splash -> (login | role home). Nothing public exists in this app.
import React, { useState } from 'react';
import { Redirect } from 'expo-router';
import { Splash } from '../src/ui/Splash';
import { useSession } from '../src/core/session';

export default function Gate() {
  const { status, me, addingAccount } = useSession();
  const [splashDone, setSplashDone] = useState(false);
  if (!splashDone || status === 'booting') return <Splash onDone={() => setSplashDone(true)} />;
  if (status === 'signedOut' || addingAccount || !me) return <Redirect href="/login" />;
  return <Redirect href={me.role === 'student' ? '/(student)' : '/(staff)'} />;
}
