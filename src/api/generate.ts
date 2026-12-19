interface RequestBody {
  keywords: string;
  addNumber: boolean;
  addSpecialChar: boolean;
  includeSpaces: boolean;
  length: number;
}

interface ApiResponse {
  passphrases: string[];
  success: boolean;
  error?: string;
  details?: string;
}

export async function generatePassphrases(
  requestBody: RequestBody
): Promise<string[]> {
  const { keywords, addNumber, addSpecialChar, includeSpaces, length } = requestBody;

  if (!keywords || keywords.trim().length === 0) {
    throw new Error('Keywords are required');
  }

  try {
    const response = await fetch('/api/generate-passphrases', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        keywords: keywords.trim(),
        addNumber,
        addSpecialChar,
        includeSpaces,
        length,
      }),
    });

    if (!response.ok) {
      const errorData: Partial<ApiResponse> = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const data: ApiResponse = await response.json();

    if (!data.success || !Array.isArray(data.passphrases) || data.passphrases.length === 0) {
      throw new Error(data.error || 'Failed to generate passphrases');
    }

    return data.passphrases;
  } catch (error) {
    // Never fall back to client-generated passphrases: they would be low entropy.
    console.error('Passphrase generation failed:', error);
    throw error;
  }
}
