// Every read of the current time goes through here, so there is one place that knows about
// the real clock; useToday takes a Clock, and the browser tests fix the date with page.clock.
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();
