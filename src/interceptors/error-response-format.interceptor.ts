import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

interface HttpLikeResponse {
  headersSent: boolean;
  status(code: number): this;
  json(body: unknown): this;
  statusCode?: number;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') return;

    const ctx = host.switchToHttp();
    const res = ctx.getResponse<HttpLikeResponse>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = 'Internal server error';

    if (exception instanceof HttpException) {
      const resp = exception.getResponse();
      if (typeof resp === 'string') {
        message = resp;
      } else if (resp && typeof resp === 'object') {
        const payload = resp as Record<string, unknown>;
        const msg = payload.message;
        if (Array.isArray(msg)) message = msg.join('; ');
        else if (typeof msg === 'string') message = msg;
        else {
          const err = payload.error;
          if (typeof err === 'string' && err) message = err;
          else message = exception.message ?? message;
        }
      } else {
        message = exception.message ?? message;
      }
    } else if (exception instanceof Error) {
      console.error('Unhandled error:', exception.message);
      console.error('Stack:', exception.stack);
      message = exception.message;
    }

    if (res.headersSent) return;

    res.status(status).json({
      data: null,
      meta: {
        status: false,
        message,
        statusCode: status,
      },
    });
  }
}
