import { MagicCard } from '@/src/components/ui/magic-card';
import { Button } from '@/src/components/ui/button';
import { useState, useEffect } from 'react';
import { Plus, Trash2, ExternalLink } from 'lucide-react';

import { safeProfileUrl, type SocialLink } from '@/src/lib/socials';
type Settings = {
  showUiLibrary: boolean;
  showSocialLinks: boolean;
  socialLinks: SocialLink[];
};
export function LegacySettings() {
  // Site Settings State
  const [settings, setSettings] = useState<Settings>({
    showUiLibrary: true,
    showSocialLinks: false,
    socialLinks: [],
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  const fetchSettings = async () => {
    setLoad('loading');
    try {
      const res = await fetch('/api/admin/settings', {
        cache: 'no-store',
        headers: { 'x-admin-session': 'check' },
      });
      const data = await res.json();
      if (!res.ok || !data || !Array.isArray(data.socialLinks))
        throw Error('Cannot read settings');
      setSettings(data);
      setLoad('ready');
    } catch {
      setLoad('error');
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const saveSettings = async () => {
    if (
      settings.showSocialLinks &&
      settings.socialLinks.some(
        (link) =>
          link.visible && (!link.platform.trim() || !safeProfileUrl(link.url)),
      )
    ) {
      alert(
        'Enter a name and a valid HTTPS or local link for every selected profile.',
      );
      return;
    }
    setSavingSettings(true);
    setSuccessMessage(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'x-admin-session': 'check',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save settings');
      }
      setSuccessMessage(
        (await res.json()).localOnly
          ? 'Settings saved locally.'
          : 'Settings updated. Site will redeploy shortly.',
      );
      // Optional: keep alert for production where HMR isn't active
      if (process.env.NODE_ENV === 'production') {
        alert('Settings updated! Site will redeploy shortly.');
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Cannot save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const addSocialLink = () => {
    const newLink = {
      id: Math.random().toString(36).substr(2, 9),
      platform: 'New Link',
      url: 'https://',
      icon: 'FaPaperclip',
    };
    setSettings({
      ...settings,
      socialLinks: [...(settings.socialLinks || []), newLink],
    });
  };

  const removeSocialLink = (id: string) => {
    setSettings({
      ...settings,
      socialLinks: settings.socialLinks.filter((l) => l.id !== id),
    });
  };

  const updateSocialLink = (id: string, field: string, value: string) => {
    setSettings({
      ...settings,
      socialLinks: settings.socialLinks.map((l) =>
        l.id === id ? { ...l, [field]: value } : l,
      ),
    });
  };

  if (load === 'loading') return <p role="status">Loading settings…</p>;
  if (load === 'error')
    return (
      <button className="manager-link" onClick={fetchSettings}>
        Could not load settings. Retry
      </button>
    );
  return (
    <>
      <div className="panel social-settings">
        <h2>Personal social links</h2>
        <label className="archive-check">
          <input
            type="checkbox"
            role="switch"
            checked={settings.showSocialLinks}
            onChange={(e) =>
              setSettings({ ...settings, showSocialLinks: e.target.checked })
            }
          />
          Show personal links on the homepage
        </label>
        <p>
          {settings.showSocialLinks
            ? 'Only the selected links appear next to Email.'
            : 'When off, only Email appears below your bio.'}
        </p>
        <fieldset disabled={!settings.showSocialLinks}>
          <legend>Links to show when enabled</legend>
          {settings.socialLinks.map((link) => (
            <label key={link.id} className="archive-check">
              <input
                type="checkbox"
                checked={link.visible === true}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    socialLinks: settings.socialLinks.map((item) =>
                      item.id === link.id
                        ? { ...item, visible: e.target.checked }
                        : item,
                    ),
                  })
                }
              />
              {link.platform}
            </label>
          ))}
        </fieldset>
        <button
          className="action"
          disabled={savingSettings}
          onClick={saveSettings}
        >
          {savingSettings ? 'Saving…' : 'Save settings'}
        </button>
        {successMessage && <p role="status">{successMessage}</p>}
      </div>
      <details>
        <summary className="manager-link">
          Manage link addresses and legacy settings
        </summary>
        <div className="bg-black text-white rounded-2xl p-4 space-y-6">
          <label>
            <input
              type="checkbox"
              checked={settings.showUiLibrary}
              onChange={(e) =>
                setSettings({ ...settings, showUiLibrary: e.target.checked })
              }
            />{' '}
            Legacy UI library
          </label>
          {/* Social Links Manager */}
          <MagicCard className="p-6 space-y-6 bg-zinc-900/50 border-zinc-800">
            <header className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold">Social Media Links</h2>
                <p className="text-sm text-zinc-500">
                  New links are hidden until selected above.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-zinc-700 hover:bg-zinc-800"
                onClick={addSocialLink}
              >
                <Plus className="w-4 h-4 mr-2" /> Add Link
              </Button>
            </header>

            <div className="space-y-3">
              {settings.socialLinks?.map((link) => (
                <div
                  key={link.id}
                  className="p-4 bg-black/40 rounded-lg border border-zinc-800 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                          Platform Name
                        </label>
                        <input
                          value={link.platform}
                          onChange={(e) =>
                            updateSocialLink(
                              link.id,
                              'platform',
                              e.target.value,
                            )
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                          Icon (react-icons)
                        </label>
                        <select
                          value={link.icon}
                          onChange={(e) =>
                            updateSocialLink(link.id, 'icon', e.target.value)
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        >
                          <option value="FaXTwitter">Twitter/X</option>
                          <option value="FaGithub">GitHub</option>
                          <option value="FaLinkedin">LinkedIn</option>
                          <option value="FaPaperclip">Generic / Resume</option>
                        </select>
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10"
                      onClick={() => removeSocialLink(link.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                      URL
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={link.url}
                        onChange={(e) =>
                          updateSocialLink(link.id, 'url', e.target.value)
                        }
                        placeholder="https://..."
                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                      <a
                        href={safeProfileUrl(link.url) ? link.url : undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-zinc-800 rounded hover:bg-zinc-700 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-zinc-400" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}

              {(!settings.socialLinks || settings.socialLinks.length === 0) && (
                <div className="text-center py-8 border border-dashed border-zinc-800 rounded-lg text-zinc-500 text-sm">
                  No social links added yet.
                </div>
              )}

              <Button
                type="button"
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white mt-4"
                onClick={saveSettings}
                disabled={savingSettings}
              >
                {savingSettings ? 'Updating...' : 'Save All Changes'}
              </Button>
            </div>
          </MagicCard>
        </div>
      </details>
    </>
  );
}
