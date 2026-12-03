import { Check, Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiFetch, type ApiKeyItem } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

export function ApiKeysPage() {
  const { lang } = usePreferences();
  const uk = lang === 'uk';
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    apiFetch<{ apiKeys: ApiKeyItem[] }>('/v1/api-keys').then((res) => setKeys(res.apiKeys));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ rawKey: string }>('/v1/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() }),
    });
    setNewRawKey(res.rawKey);
    setName('');
    load();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/v1/api-keys/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title={uk ? 'Профіль та API Токени' : 'Profile & API Keys'}
        description={
          uk
            ? 'Персональні Bearer-токени для доступу до /v1/* та підключення /mcp сервера.'
            : 'Personal Bearer tokens for /v1/* endpoints and the /mcp server.'
        }
        icon={<KeyRound className="size-5 text-primary" />}
      >
        <Dialog
          open={open}
          onOpenChange={(v) => {
            setOpen(v);
            if (!v) setNewRawKey(null);
          }}
        >
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" />
              {uk ? 'Випустити токен' : 'New API Key'}
            </Button>
          </DialogTrigger>
          <DialogContent>
            {newRawKey ? (
              <div className="space-y-3">
                <DialogHeader>
                  <DialogTitle>{uk ? 'Збережіть ваш токен' : 'Save your API key'}</DialogTitle>
                </DialogHeader>
                <p className="text-xs text-muted-foreground">
                  {uk
                    ? 'Токен показується лише один раз. Скопіюйте його зараз.'
                    : 'This key is shown only once. Copy it now.'}
                </p>
                <pre className="overflow-x-auto rounded-lg border border-border/60 bg-background p-3 font-mono text-xs">
                  {newRawKey}
                </pre>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    navigator.clipboard.writeText(newRawKey);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  {copied ? (uk ? 'Скопійовано' : 'Copied') : uk ? 'Копіювати токен' : 'Copy Key'}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4">
                <DialogHeader>
                  <DialogTitle>{uk ? 'Створити API токен' : 'Create API Key'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-1.5">
                  <Label>{uk ? 'Назва токена' : 'Key Name'}</Label>
                  <Input
                    placeholder="Claude MCP"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">{uk ? 'Згенерувати' : 'Generate Key'}</Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="border-border/60 bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{uk ? 'Назва' : 'Name'}</TableHead>
                <TableHead>{uk ? 'Префікс' : 'Prefix'}</TableHead>
                <TableHead>{uk ? 'Останнє використання' : 'Last Used'}</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-xs text-muted-foreground">
                    {uk ? 'Токенів ще немає' : 'No API keys created yet'}
                  </TableCell>
                </TableRow>
              ) : (
                keys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="text-xs font-medium">{k.name}</TableCell>
                    <TableCell className="font-mono text-xs">{k.keyPrefix}...</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {k.lastUsedAt
                        ? new Date(k.lastUsedAt).toLocaleString()
                        : uk
                          ? 'Ще не використовувався'
                          : 'Never'}
                    </TableCell>
                    <TableCell>
                      <Button size="icon-xs" variant="ghost" onClick={() => handleDelete(k.id)}>
                        <Trash2 className="size-3.5 text-muted-foreground" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
