
      export default function handler(req, res) {
        const data = { message: 'Hello from the new API!' };
        res.status(200).json(data);
      }
    