import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { PipelineRecord, LoiData, QuestionnaireAnswer, TcHandoffData } from '../types/deal';

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/calendar.events',
];

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && cachedAccessToken) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else {
      if (!isSigningIn && onAuthFailure) {
        onAuthFailure();
      }
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain OAuth access token from Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: any) {
    console.error('Google Sign-in failed:', err);
    throw err;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const googleLogout = async (): Promise<void> => {
  await signOut(auth);
  cachedAccessToken = null;
};

// ---------------- Google Sheets Integration (Stage 3) ----------------

const PIPELINE_COLUMNS = [
  'Lead ID',
  'Date Queued',
  'Address',
  'Market State',
  'Lead Channel',
  'Contact Role',
  'Contact Name',
  'Phone',
  'Email',
  'Asking Price',
  'Est. Value',
  'Est. Debt Payoff',
  'Equity %',
  'DOM',
  'Matrix Score',
  'Tier',
  'Pipeline Stage',
  'Callback',
  'Notes',
];

export async function saveRecordToGoogleSheet(
  record: PipelineRecord,
  existingSpreadsheetId?: string
): Promise<{ spreadsheetId: string; url: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Workspace.');

  let spreadsheetId = existingSpreadsheetId;

  // If no existing sheet provided, create a new one
  if (!spreadsheetId) {
    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          title: 'WeThree — Creative Acquisition Pipeline',
        },
        sheets: [
          {
            properties: {
              title: 'Pipeline',
              gridProperties: { rowCount: 100, columnCount: 25 },
            },
            data: [
              {
                startRow: 0,
                startColumn: 0,
                rowData: [
                  {
                    values: PIPELINE_COLUMNS.map((col) => ({
                      userEnteredValue: { stringValue: col },
                      userEnteredFormat: {
                        textFormat: { bold: true },
                        backgroundColor: { red: 0.9, green: 0.92, blue: 0.96 },
                      },
                    })),
                  },
                ],
              },
            ],
          },
        ],
      }),
    });

    if (!createRes.ok) {
      const errJson = await createRes.json().catch(() => ({}));
      throw new Error(errJson?.error?.message || 'Failed to create Google Sheet');
    }

    const createData = await createRes.json();
    spreadsheetId = createData.spreadsheetId;
  }

  // Row values
  const rowValues = [
    record.leadId,
    record.dateQueued,
    record.address,
    record.marketState,
    record.leadChannel,
    record.contactRole,
    record.contactName,
    record.phone,
    record.email,
    record.askingPrice,
    record.estValue,
    record.estDebtPayoff ?? 'unknown',
    record.equityPercent,
    record.dom,
    record.matrixScore,
    record.tier,
    record.pipelineStage,
    record.callback,
    record.notes,
  ];

  // Append row
  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Pipeline!A1:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [rowValues],
      }),
    }
  );

  if (!appendRes.ok) {
    const errJson = await appendRes.json().catch(() => ({}));
    throw new Error(errJson?.error?.message || 'Failed to append row to Google Sheet');
  }

  return {
    spreadsheetId: spreadsheetId!,
    url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
  };
}

// ---------------- Google Docs LOI Integration (Stage 9) ----------------

export async function saveLoiToGoogleDoc(
  loi: LoiData,
  formattedLoiText: string
): Promise<{ documentId: string; url: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Workspace.');

  // Create document
  const title = `LOI - WeThree - ${loi.propertyAddress || 'Property'}`;
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  if (!createRes.ok) {
    const errJson = await createRes.json().catch(() => ({}));
    throw new Error(errJson?.error?.message || 'Failed to create Google Doc');
  }

  const docData = await createRes.json();
  const documentId = docData.documentId;

  // Insert text into Document
  const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        {
          insertText: {
            location: { index: 1 },
            text: formattedLoiText,
          },
        },
      ],
    }),
  });

  if (!updateRes.ok) {
    console.warn('Doc created, text insertion warning:', await updateRes.text().catch(() => ''));
  }

  return {
    documentId,
    url: `https://docs.google.com/document/d/${documentId}/edit`,
  };
}

// ---------------- Google Forms Questionnaire (Stage 6) ----------------

export async function createGoogleFormQuestionnaire(
  address: string,
  questions: QuestionnaireAnswer[]
): Promise<{ formId: string; formUrl: string; responderUrl: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Workspace.');

  const formRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: `Seller Creative Finance Questionnaire — ${address}`,
        documentTitle: `WeThree Questionnaire - ${address}`,
      },
    }),
  });

  if (!formRes.ok) {
    const err = await formRes.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to create Google Form');
  }

  const formData = await formRes.json();
  const formId = formData.formId;

  // Batch update with questions
  const items = questions.map((q, idx) => ({
    createItem: {
      item: {
        title: `${idx + 1}. ${q.question}`,
        description: q.explainerForAgent || 'Please provide details for transaction underwriting.',
        questionItem: {
          question: {
            required: true,
            textQuestion: { paragraph: true },
          },
        },
      },
      location: { index: idx },
    },
  }));

  await fetch(`https://forms.googleapis.com/v1/forms/${formId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests: items }),
  }).catch(() => null);

  return {
    formId,
    formUrl: `https://docs.google.com/forms/d/${formId}/edit`,
    responderUrl: formData.responderUri || `https://docs.google.com/forms/d/${formId}/viewform`,
  };
}

// ---------------- Gmail Draft for TC Handoff (Stage 10) ----------------

export async function createGmailDraft(
  handoff: TcHandoffData
): Promise<{ draftId: string; threadId?: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Workspace.');

  const emailLines = [
    `To: ${handoff.tcEmailRecipient}`,
    `Subject: ${handoff.emailSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    handoff.emailBody,
  ];
  const rawEmail = emailLines.join('\r\n');
  const base64EncodedEmail = btoa(unescape(encodeURIComponent(rawEmail)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        raw: base64EncodedEmail,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to create Gmail draft');
  }

  const data = await res.json();
  return { draftId: data.id, threadId: data.message?.threadId };
}

// ---------------- Google Calendar Callback (Stage 3 & 5) ----------------

export async function createCalendarCallbackEvent(
  address: string,
  contactName: string,
  callbackDateTimeIso: string
): Promise<{ eventId: string; htmlLink: string }> {
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated with Google Workspace.');

  const startTime = new Date(callbackDateTimeIso);
  const endTime = new Date(startTime.getTime() + 20 * 60 * 1000); // 20-minute call

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: `Call 2 (Precedent Pitch) — ${address} (${contactName})`,
      description: `WeThree acquisition Call 2 callback for ${address}.\nContact: ${contactName}\nIdentity: Acquisition Manager for WeThree\nStrategy: Anchor to $400k precedent, present upfront payout stack, enforce scarcity.`,
      start: { dateTime: startTime.toISOString() },
      end: { dateTime: endTime.toISOString() },
      reminders: {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: 10 }],
      },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to schedule Calendar event');
  }

  const data = await res.json();
  return { eventId: data.id, htmlLink: data.htmlLink };
}
