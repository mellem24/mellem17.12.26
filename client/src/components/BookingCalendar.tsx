import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Clock, Calendar as CalendarIcon, Check } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useAvailability, useCreateBooking } from "@/hooks/use-bookings";
import { useToast } from "@/hooks/use-toast";

export function BookingCalendar() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const dateStr = selectedDate ? format(selectedDate, "yyyy-MM-dd") : null;
  const { data: slots, isLoading } = useAvailability(dateStr);
  const { mutate: createBooking, isPending } = useCreateBooking();
  const { toast } = useToast();
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const handleBooking = () => {
    if (!dateStr || !selectedSlot) return;
    createBooking({ date: dateStr, timeSlot: selectedSlot }, {
      onSuccess: () => {
        toast({ title: "Запись подтверждена", description: `Вы записаны на ${format(selectedDate!, "d MMMM", { locale: ru })} в ${selectedSlot}` });
        setSelectedSlot(null);
      }
    });
  };

  return (
    <Card className="border-none shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-primary" /> Онлайн-запись на звонок
        </CardTitle>
        <CardDescription>Выберите удобную дату и время (рабочие часы: 09:00 - 19:00)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-1 border rounded-xl p-4 bg-muted/10">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => {
                setSelectedDate(date);
                setSelectedSlot(null);
              }}
              disabled={(date) => date < new Date(new Date().setHours(0,0,0,0)) || date.getDay() === 0 || date.getDay() === 6}
              locale={ru}
              className="rounded-md"
            />
          </div>
          
          <div className="flex-1 space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Clock className="w-4 h-4" /> Доступное время
            </h4>
            
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : !slots || slots.length === 0 ? (
              <div className="text-center py-8 bg-muted/20 rounded-xl border border-dashed">
                <p className="text-sm text-muted-foreground">На этот день нет свободных слотов</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {slots.map((slot: string) => (
                  <Button
                    key={slot}
                    variant={selectedSlot === slot ? "default" : "outline"}
                    className="h-10"
                    onClick={() => setSelectedSlot(slot)}
                  >
                    {slot}
                  </Button>
                ))}
              </div>
            )}

            {selectedSlot && (
              <div className="pt-4 border-t">
                <Button 
                  className="w-full h-12 gap-2 shadow-lg shadow-primary/20" 
                  disabled={isPending}
                  onClick={handleBooking}
                >
                  {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Записаться на {selectedSlot}
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
