import { RequestHandler } from 'express';
import { presentEvent } from '../presenters';
import { EventService } from '../services/eventService';

type IdParams = { id: string };

export function eventController(events: EventService) {
  const list: RequestHandler = async (_req, res) => {
    res.json((await events.listUpcoming()).map(presentEvent));
  };

  const search: RequestHandler = async (_req, res) => {
    res.json((await events.search(res.locals.query)).map(presentEvent));
  };

  const create: RequestHandler = async (req, res) => {
    res.status(201).json(presentEvent(await events.create(req.body)));
  };

  const update: RequestHandler<IdParams> = async (req, res) => {
    res.json(presentEvent(await events.update(req.params.id, req.body)));
  };

  const remove: RequestHandler<IdParams> = async (req, res) => {
    await events.delete(req.params.id);
    res.status(204).end();
  };

  const addSeats: RequestHandler<IdParams> = async (req, res) => {
    res.json(presentEvent(await events.addSeats(req.params.id, req.body.seats)));
  };

  return { list, search, create, update, remove, addSeats };
}
