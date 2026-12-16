import React from 'react';
import { Empty, Page } from '../../src/ui/kit';
// The website's AI Tutor (js/legacy-ai-tutor.js) is a self-contained DEMO with prepared answers: there is no AI model or backend behind it,
// so the app does not pretend otherwise. The screen exists (class flag `ai_tutor`) and will be wired when a real tutor backend is provided.
export default function AiTutor() {
  return <Page title="AI Tutor" subtitle="Connecting Center" back={false}><Empty icon="chatbubble-ellipses-outline" title="AI Tutor is not connected yet" hint="The website version is a demonstration with prepared answers. It will be available here once a real tutor service is connected." /></Page>;
}
