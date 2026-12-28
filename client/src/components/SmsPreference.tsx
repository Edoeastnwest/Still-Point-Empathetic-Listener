import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function SmsPreference() {
  const utils = trpc.useUtils();
  const saved = trpc.stillpoint.notifications.smsPreference.useQuery(undefined, { retry: false });
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);
  const save = trpc.stillpoint.notifications.saveSmsPreference.useMutation({
    onSuccess: async (result) => {
      await utils.stillpoint.notifications.smsPreference.invalidate();
      setPhone(""); setAgreed(false);
      toast.success(result.phone ? "Text notices are on." : "Text notices are off.");
    },
    onError: () => toast.error("Your text preference was not saved. Use a number like +12155550100."),
  });
  if (!saved.data?.available) return null;
  if (saved.data.phone) {
    return <div className="flex items-center justify-between gap-3 text-sm text-[#34483e]"><span>Text notices to {saved.data.phone}</span><Button type="button" variant="outline" size="sm" disabled={save.isPending} onClick={() => save.mutate({ phone: null })} className="min-h-11">Turn off</Button></div>;
  }
  return <form className="space-y-2 text-sm text-[#34483e]" onSubmit={(event) => { event.preventDefault(); save.mutate({ phone: phone.trim(), consent: true }); }}>
    <label htmlFor="sms-phone" className="block">Mobile number for text notices</label>
    <input id="sms-phone" type="tel" autoComplete="tel" placeholder="+12155550100" value={phone} onChange={(event) => setPhone(event.target.value)} className="min-h-11 w-full rounded-xl border border-[#d8d2c6] bg-white px-3" />
    <label className="flex items-start gap-2 text-xs text-[#536057]"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5" /><span>I agree to receive texts about my sessions from Stillpoint. Message and data rates may apply. Reply STOP to opt out.</span></label>
    <Button type="submit" size="sm" disabled={!agreed || !phone.trim() || save.isPending} className="min-h-11">Turn on texts</Button>
  </form>;
}
