import { bookingSummarySchema } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@ticket-booking/ui/components/card";

const sampleBooking = bookingSummarySchema.parse({
  id: "booking-1",
  eventName: "Sample Event",
  seats: 2,
});

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Ticket Booking Demo</h1>
        <p className="text-muted-foreground">
          Shared type import verified: {sampleBooking.eventName} ({sampleBooking.seats} seats)
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Booking summary</CardTitle>
          <CardDescription>{sampleBooking.seats} seats reserved</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">Booking ID: {sampleBooking.id}</p>
        </CardContent>
        <CardFooter>
          <Button>Continue booking</Button>
        </CardFooter>
      </Card>
    </main>
  );
}
