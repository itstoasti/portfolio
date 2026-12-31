import { MagicCard } from '@/src/components/ui/magic-card';
import { Button } from '@/src/components/ui/button';
import { useState, useEffect } from 'react';
import { Plus, Trash2, ExternalLink } from 'lucide-react';

type SocialLink = { id: string; platform: string; icon: string; url: string };
type Settings = {
  showUiLibrary: boolean;
  showSocialLinks: boolean;
  socialLinks: SocialLink[];
};
export function LegacySettings() {
  // Site Settings State
  const [settings, setSettings] = useState<Settings>({
    showUiLibrary: true,
    showSocialLinks: true,
    socialLinks: [],
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (data && !data.error) {
        setSettings(data);
      }
    } catch (err) {
      console.error('Failed to fetch settings', err);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const saveSettings = async () => {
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

  return (
    <div className="bg-black text-white rounded-2xl p-4 space-y-6">
      <MagicCard className="p-6 space-y-6 bg-zinc-900/50 border-zinc-800">
        <header className="space-y-1">
          {successMessage && (
            <div className="p-4 mb-4 bg-cyan-500/10 border border-cyan-500/20 rounded-lg flex items-center justify-between animate-in fade-in slide-in-from-top-2">
              <p className="text-cyan-400 text-sm font-medium">
                {successMessage}
              </p>
              <button
                onClick={() => setSuccessMessage(null)}
                className="text-cyan-400/50 hover:text-cyan-400"
              >
                <Plus className="w-4 h-4 rotate-45" />
              </button>
            </div>
          )}
          <h2 className="text-xl font-semibold">Site Visibility</h2>
          <p className="text-sm text-zinc-500">
            Toggle sections on or off the public site.
          </p>
        </header>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-black/40 rounded-lg border border-zinc-800">
            <div className="space-y-0.5">
              <label className="text-sm font-medium text-zinc-200">
                UI Library Section
              </label>
              <p className="text-xs text-zinc-500">
                The bento grid folder icon
              </p>
            </div>
            <button
              onClick={() =>
                setSettings({
                  ...settings,
                  showUiLibrary: !settings.showUiLibrary,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors duration-200 relative ${settings.showUiLibrary ? 'bg-cyan-600' : 'bg-zinc-700'}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200 ${settings.showUiLibrary ? 'left-7' : 'left-1'}`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-black/40 rounded-lg border border-zinc-800">
            <div className="space-y-0.5">
              <label className="text-sm font-medium text-zinc-200">
                Social Links Section
              </label>
              <p className="text-xs text-zinc-500">
                Twitter, GitHub, Resume links in Hero
              </p>
            </div>
            <button
              onClick={() =>
                setSettings({
                  ...settings,
                  showSocialLinks: !settings.showSocialLinks,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors duration-200 relative ${settings.showSocialLinks ? 'bg-cyan-600' : 'bg-zinc-700'}`}
            >
              <div
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-200 ${settings.showSocialLinks ? 'left-7' : 'left-1'}`}
              />
            </button>
          </div>

          <Button
            type="button"
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
            onClick={saveSettings}
            disabled={savingSettings}
          >
            {savingSettings ? 'Updating...' : 'Update Settings'}
          </Button>
        </div>
      </MagicCard>

      {/* Social Links Manager */}
      <MagicCard className="p-6 space-y-6 bg-zinc-900/50 border-zinc-800">
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">Social Media Links</h2>
            <p className="text-sm text-zinc-500">
              Manage icons shown in the Hero section.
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
                        updateSocialLink(link.id, 'platform', e.target.value)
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
                    href={link.url}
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
  );
}
