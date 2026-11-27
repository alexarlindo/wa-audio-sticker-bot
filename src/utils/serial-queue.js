/**
 * Executa tarefas uma de cada vez, pela ordem em que chegam.
 * Evita várias conversões de ffmpeg em paralelo quando muita gente usa o comando.
 */
export function createSerialQueue() {
  let tail = Promise.resolve()

  return function enqueue(task) {
    const run = tail.then(task)
    tail = run.catch(() => {})
    return run
  }
}
